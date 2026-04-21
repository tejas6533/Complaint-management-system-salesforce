public class CaseTriggerhandlerclass {

    // 🔹 Handle before insert/update
    public static void handleBefore(List<Case> caseList) {

        for (Case c : caseList) {

            // Auto Priority based on subject
            if (c.Subject != null && c.Subject.toLowerCase().contains('urgent')) {
                c.Priority = 'High';
            }
            if (c.Subject != null && c.Subject.toLowerCase().contains('critical')) {
                c.Priority = 'High';
            }

            // Default Status
            if (c.Status == null) {
                c.Status = 'New';
            }

            // Auto assign priority based on description length (complex = high)
            if (c.Description != null && c.Description.length() > 200 && c.Priority != 'High') {
                c.Priority = 'Medium';
            }
        }
    }

    // 🔹 Handle after insert - Send notifications
    public static void handleAfterInsert(List<Case> caseList) {
        sendCaseCreationNotification(caseList);
    }

    // 🔹 Handle after update - Send notifications
    public static void handleAfterUpdate(List<Case> newCases, Map<Id, Case> oldCaseMap) {
        List<Case> changedCases = new List<Case>();
        
        for(Case newCase : newCases) {
            Case oldCase = oldCaseMap.get(newCase.Id);
            if(oldCase.Status != newCase.Status) {
                changedCases.add(newCase);
            }
        }
        
        if(!changedCases.isEmpty()) {
            sendStatusChangeNotification(changedCases);
        }
    }

    // 🔹 Send email notification when case is created
    private static void sendCaseCreationNotification(List<Case> caseList) {
        try {
            List<Messaging.SingleEmailMessage> emailList = new List<Messaging.SingleEmailMessage>();
            
            for(Case c : caseList) {
                Messaging.SingleEmailMessage email = new Messaging.SingleEmailMessage();
                email.setToAddresses(new String[] { 'admin@complaintsystem.com' });
                email.setSubject('New Case Created: ' + c.Subject);
                email.setPlainTextBody('A new case has been created:\n\n' +
                    'Subject: ' + c.Subject + '\n' +
                    'Priority: ' + c.Priority + '\n' +
                    'Status: ' + c.Status + '\n' +
                    'Description: ' + (c.Description != null ? c.Description : 'N/A'));
                emailList.add(email);
            }
            
            if(!emailList.isEmpty()) {
                Messaging.sendEmail(emailList);
            }
        } catch(Exception e) {
            System.debug('Email notification failed: ' + e.getMessage());
        }
    }

    // 🔹 Send email when status changes
    private static void sendStatusChangeNotification(List<Case> caseList) {
        try {
            List<Messaging.SingleEmailMessage> emailList = new List<Messaging.SingleEmailMessage>();
            
            for(Case c : caseList) {
                Messaging.SingleEmailMessage email = new Messaging.SingleEmailMessage();
                email.setToAddresses(new String[] { 'admin@complaintsystem.com' });
                email.setSubject('Case Status Updated: ' + c.Subject);
                email.setPlainTextBody('Case status has been updated:\n\n' +
                    'Subject: ' + c.Subject + '\n' +
                    'New Status: ' + c.Status + '\n' +
                    'Priority: ' + c.Priority);
                emailList.add(email);
            }
            
            if(!emailList.isEmpty()) {
                Messaging.sendEmail(emailList);
            }
        } catch(Exception e) {
            System.debug('Status notification failed: ' + e.getMessage());
        }
    }
}