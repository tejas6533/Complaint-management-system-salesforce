import { LightningElement } from 'lwc';
import getCases from '@salesforce/apex/CaseController.getCases';
import getCaseStatistics from '@salesforce/apex/CaseController.getCaseStatistics';
import updateCaseStatus from '@salesforce/apex/CaseController.updateCaseStatus';
import createCase from '@salesforce/apex/CaseController.createCase';
import deleteCase from '@salesforce/apex/CaseController.deleteCase';
import updateCaseDescription from '@salesforce/apex/CaseController.updateCaseDescription';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

const columns = [
    { label: 'Subject', fieldName: 'Subject' },
    { label: 'Status', fieldName: 'Status' },
    { label: 'Priority', fieldName: 'Priority' },
    { label: 'Owner', fieldName: 'OwnerName', fieldName: 'Owner.Name' },
    { label: 'Created', fieldName: 'CreatedDate', type: 'date' },
    {
        type: 'action',
        typeAttributes: {
            rowActions: [
                { label: 'View', name: 'view_details' },
                { label: 'Close', name: 'close_case' },
                { label: 'Delete', name: 'delete_case' }
            ]
        }
    }
];

export default class CaseList extends LightningElement {

    columns = columns;
    cases = [];
    allCases = [];
    
    // UI State
    showCreateModal = false;
    showDetailsModal = false;
    selectedCase = null;
    
    // Create Case Form
    newCaseSubject = '';
    newCaseDescription = '';
    newCasePriority = 'Medium';
    
    // Filters
    selectedStatus = '';
    selectedPriority = '';
    searchTerm = '';
    
    // Statistics
    totalCases = 0;
    openCases = 0;
    highPriorityCases = 0;
    closedCases = 0;
    
    // Options
    statusOptions = [
        { label: '-- Clear Filter --', value: '' },
        { label: 'New', value: 'New' },
        { label: 'In Progress', value: 'In Progress' },
        { label: 'Closed', value: 'Closed' },
        { label: 'On Hold', value: 'On Hold' }
    ];
    
    priorityOptions = [
        { label: '-- Clear Filter --', value: '' },
        { label: 'High', value: 'High' },
        { label: 'Medium', value: 'Medium' },
        { label: 'Low', value: 'Low' }
    ];

    refreshInterval;

    connectedCallback() {
        // Load data immediately
        this.loadCases();
        
        // Auto-refresh every 10 seconds to show cases created directly in Salesforce
        this.refreshInterval = setInterval(() => {
            this.loadCases();
        }, 10000);
    }

    disconnectedCallback() {
        // Clear interval when component is destroyed
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }

    // 📥 Load Cases imperatively (not cached)
    loadCases() {
        getCases()
            .then(result => {
                this.allCases = result;
                this.cases = result;
                this.updateStatistics();
            })
            .catch(error => {
                this.showToast('Error', 'Failed to load cases', 'error');
                console.error(error);
            });
    }

    // 📊 Update Statistics
    updateStatistics() {
        getCaseStatistics()
            .then(stats => {
                this.totalCases = this.allCases.length;
                this.openCases = this.allCases.filter(c => c.Status !== 'Closed').length;
                this.closedCases = this.allCases.filter(c => c.Status === 'Closed').length;
                this.highPriorityCases = this.allCases.filter(c => c.Priority === 'High').length;
            })
            .catch(error => console.error('Stats error:', error));
    }

    // 🔍 Search Cases
    handleSearch(event) {
        this.searchTerm = event.target.value;
        this.applyFilters();
    }

    // 🏷️ Status Filter
    handleStatusChange(event) {
        this.selectedStatus = event.detail.value;
        this.applyFilters();
    }

    // 🎯 Priority Filter
    handlePriorityChange(event) {
        this.selectedPriority = event.detail.value;
        this.applyFilters();
    }

    // 📋 Apply Filters
    applyFilters() {
        let filtered = this.allCases;

        // Search filter
        if (this.searchTerm) {
            filtered = filtered.filter(c =>
                c.Subject.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                (c.Description && c.Description.toLowerCase().includes(this.searchTerm.toLowerCase()))
            );
        }

        // Status filter
        if (this.selectedStatus) {
            filtered = filtered.filter(c => c.Status === this.selectedStatus);
        }

        // Priority filter
        if (this.selectedPriority) {
            filtered = filtered.filter(c => c.Priority === this.selectedPriority);
        }

        this.cases = filtered;
    }

    // 🔄 Refresh
    handleRefresh() {
        this.loadCases();
        this.showToast('Success', 'Data refreshed', 'success');
    }

    // ➕ Open Create Modal
    handleOpenCreateModal() {
        this.newCaseSubject = '';
        this.newCaseDescription = '';
        this.newCasePriority = 'Medium';
        this.showCreateModal = true;
    }

    // ❌ Close Create Modal
    handleCloseCreateModal() {
        this.showCreateModal = false;
    }

    // 📝 Create Case Form Handlers
    handleSubjectChange(event) {
        this.newCaseSubject = event.target.value;
    }

    handleDescriptionChange(event) {
        this.newCaseDescription = event.target.value;
    }

    handleNewCasePriorityChange(event) {
        this.newCasePriority = event.detail.value;
    }

    // 💾 Create Case
    handleCreateCase() {
        if (!this.newCaseSubject.trim()) {
            this.showToast('Error', 'Subject is required', 'error');
            return;
        }

        createCase({
            subject: this.newCaseSubject,
            description: this.newCaseDescription,
            priority: this.newCasePriority
        })
            .then(() => {
                this.showToast('Success', 'Case created successfully', 'success');
                this.showCreateModal = false;
                this.loadCases();
            })
            .catch(error => {
                this.showToast('Error', error.body.message, 'error');
                console.error(error);
            });
    }

    // 👁️ Table Row Actions
    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'view_details') {
            this.viewCaseDetails(row);
        } else if (actionName === 'close_case') {
            this.closeCase(row.Id);
        } else if (actionName === 'delete_case') {
            this.deleteCase(row.Id);
        }
    }

    // 📄 View Case Details
    viewCaseDetails(caseRecord) {
        this.selectedCase = { ...caseRecord };
        this.showDetailsModal = true;
    }

    // 🕐 Get Formatted Created Date
    get formattedCreatedDate() {
        if (this.selectedCase && this.selectedCase.CreatedDate) {
            return new Date(this.selectedCase.CreatedDate).toLocaleDateString();
        }
        return '';
    }

    // 📝 Handle Status Change in Details
    handleStatusDetailsChange(event) {
        this.selectedCase.Status = event.detail.value;
    }

    // 📝 Handle Description Change in Details
    handleDescriptionDetailsChange(event) {
        this.selectedCase.Description = event.target.value;
    }

    // 💾 Save Case Details
    handleSaveDetails() {
        updateCaseStatus({ caseId: this.selectedCase.Id, status: this.selectedCase.Status })
            .then(() => {
                return updateCaseDescription({ caseId: this.selectedCase.Id, description: this.selectedCase.Description });
            })
            .then(() => {
                this.showToast('Success', 'Case updated successfully', 'success');
                this.showDetailsModal = false;
                this.loadCases();
            })
            .catch(error => {
                this.showToast('Error', 'Failed to update case', 'error');
                console.error(error);
            });
    }

    // ❌ Close Case
    closeCase(caseId) {
        updateCaseStatus({ caseId: caseId, status: 'Closed' })
            .then(() => {
                this.showToast('Success', 'Case closed successfully', 'success');
                this.loadCases();
            })
            .catch(error => {
                this.showToast('Error', 'Failed to close case', 'error');
                console.error(error);
            });
    }

    // 🗑️ Delete Case
    handleDeleteCase() {
        if (!confirm('Are you sure you want to delete this case?')) {
            return;
        }

        deleteCase({ caseId: this.selectedCase.Id })
            .then(() => {
                this.showToast('Success', 'Case deleted successfully', 'success');
                this.showDetailsModal = false;
                this.loadCases();
            })
            .catch(error => {
                this.showToast('Error', 'Failed to delete case', 'error');
                console.error(error);
            });
    }

    handleCloseDetailsModal() {
        this.showDetailsModal = false;
        this.selectedCase = null;
    }

    deleteCase(caseId) {
        if (!confirm('Are you sure you want to delete this case?')) {
            return;
        }

        deleteCase({ caseId: caseId })
            .then(() => {
                this.showToast('Success', 'Case deleted successfully', 'success');
                this.loadCases();
            })
            .catch(error => {
                this.showToast('Error', 'Failed to delete case', 'error');
                console.error(error);
            });
    }

    // 🔔 Toast Notification
    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title,
                message,
                variant
            })
        );
    }
}