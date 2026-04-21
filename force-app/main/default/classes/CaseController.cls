public with sharing class CaseController {

    // 🔹 Get all cases
    @AuraEnabled
    public static List<Case> getCases() {
        return [
            SELECT Id, Subject, Status, Priority, CreatedDate, Description, OwnerId, Owner.Name
            FROM Case
            ORDER BY CreatedDate DESC
        ];
    }

    // 🔹 Search cases by subject
    @AuraEnabled(cacheable=true)
    public static List<Case> searchCases(String searchTerm) {
        if(String.isBlank(searchTerm)){
            return getCases();
        }
        
        String search = '%' + searchTerm.trim() + '%';
        return [
            SELECT Id, Subject, Status, Priority, CreatedDate, OwnerId, Owner.Name
            FROM Case
            WHERE Subject LIKE :search
            ORDER BY CreatedDate DESC
        ];
    }

    // 🔹 Filter cases by status and priority
    @AuraEnabled(cacheable=true)
    public static List<Case> filterCases(String status, String priority) {
        if(String.isBlank(status) && String.isBlank(priority)){
            return getCases();
        }
        
        if(!String.isBlank(status) && !String.isBlank(priority)){
            return [
                SELECT Id, Subject, Status, Priority, CreatedDate, OwnerId, Owner.Name
                FROM Case
                WHERE Status = :status AND Priority = :priority
                ORDER BY CreatedDate DESC
            ];
        } else if(!String.isBlank(status)){
            return [
                SELECT Id, Subject, Status, Priority, CreatedDate, OwnerId, Owner.Name
                FROM Case
                WHERE Status = :status
                ORDER BY CreatedDate DESC
            ];
        } else {
            return [
                SELECT Id, Subject, Status, Priority, CreatedDate, OwnerId, Owner.Name
                FROM Case
                WHERE Priority = :priority
                ORDER BY CreatedDate DESC
            ];
        }
    }

    // 🔹 Get case statistics
    @AuraEnabled(cacheable=true)
    public static Map<String, Integer> getCaseStatistics() {
        Map<String, Integer> stats = new Map<String, Integer>();
        
        List<AggregateResult> statusStats = [
            SELECT Status, COUNT(Id) cnt
            FROM Case
            GROUP BY Status
        ];
        
        for(AggregateResult result : statusStats) {
            stats.put('Status_' + (String)result.get('Status'), (Integer)result.get('cnt'));
        }
        
        List<AggregateResult> priorityStats = [
            SELECT Priority, COUNT(Id) cnt
            FROM Case
            GROUP BY Priority
        ];
        
        for(AggregateResult result : priorityStats) {
            stats.put('Priority_' + (String)result.get('Priority'), (Integer)result.get('cnt'));
        }
        
        return stats;
    }

    // 🔹 Update Case Status
    @AuraEnabled
    public static void updateCaseStatus(Id caseId, String status) {

        if(caseId == null || String.isBlank(status)){
            throw new AuraHandledException('Invalid input');
        }

        Case c = [
            SELECT Id, Status 
            FROM Case 
            WHERE Id = :caseId 
            LIMIT 1
        ];

        c.Status = status;
        update c;
    }

    // 🔹 Create Case
    @AuraEnabled
    public static Case createCase(String subject, String description, String priority) {

        if(String.isBlank(subject)){
            throw new AuraHandledException('Subject is required');
        }

        Case c = new Case();
        c.Subject = subject;
        c.Description = description;
        c.Priority = String.isBlank(priority) ? 'Medium' : priority;
        c.Status = 'New';

        insert c;
        return c;
    }

    // 🔹 Delete Case
    @AuraEnabled
    public static void deleteCase(Id caseId) {
        if(caseId == null){
            throw new AuraHandledException('Case Id required');
        }

        Case c = [SELECT Id FROM Case WHERE Id = :caseId LIMIT 1];
        delete c;
    }

    // 🔹 Get single case
    @AuraEnabled(cacheable=true)
    public static Case getCaseById(Id caseId) {

        if(caseId == null){
            throw new AuraHandledException('Case Id required');
        }

        return [
            SELECT Id, Subject, Status, Priority, Description, CreatedDate, OwnerId, Owner.Name
            FROM Case
            WHERE Id = :caseId
            LIMIT 1
        ];
    }

    // 🔹 Update case description
    @AuraEnabled
    public static void updateCaseDescription(Id caseId, String description) {
        if(caseId == null){
            throw new AuraHandledException('Case Id required');
        }

        Case c = [SELECT Id, Description FROM Case WHERE Id = :caseId LIMIT 1];
        c.Description = description;
        update c;
    }
}