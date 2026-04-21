trigger CaseTrigger on Case (before insert, before update, after insert, after update) {

    if (Trigger.isBefore) {
        if (Trigger.isInsert || Trigger.isUpdate) {
            CaseTriggerhandlerclass.handleBefore(Trigger.new);
        }
    }

    if (Trigger.isAfter) {
        if (Trigger.isInsert) {
            CaseTriggerhandlerclass.handleAfterInsert(Trigger.new);
        }
        if (Trigger.isUpdate) {
            CaseTriggerhandlerclass.handleAfterUpdate(Trigger.new, Trigger.oldMap);
        }
    }
}