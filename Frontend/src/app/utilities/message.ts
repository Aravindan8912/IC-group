export const Messages = {
    error: 'Please fill required fields',
    success: 'Success',
    saved: 'Saved',
    updated: 'Updated',
    deleted: 'Deleted',
    uploaded: 'Uploaded',
    downloadReport: 'Complete',
    chooseDate: 'Please choose Date',
    dateValidate: 'Start Date must be less than End Date',
    forgotPasswordSuccess: 'Sent email to your registered email. Please check the instructions to reset password',
    resetPasswordSuccess: 'Successfully reset password',
    noSchoolSelectedError: 'Please select a school to login',

    profileUpdateSuccess: 'Successfully updated the profile',
    passwordUpdateSuccess: 'Successfully updated the password',

    icgroupTeamUserCreateSuccess: 'Successfully created team user',
    icgroupTeamUserUpdateSuccess: 'Successfully updated team user',
    icgroupTeamUserTransferSuccess: 'Successfully transferred team user',
    icgroupTeamUserDeactivateSuccess: 'Successfully deactivated team user',
    icgroupTeamUserActivateSuccess: 'Successfully activated team user',

    accountCreateSuccess: 'Successfully created account',
    accountUpdateSuccess: 'Successfully updated account',
    accountDeactivateSuccess: 'Successfully deactivated account',
    accountActivateSuccess: 'Successfully activated account',

    staffTypeSuccess: 'Successfully created the type',
    staffPositionSuccess: 'Successfully created the position',

    rosterCreateSuccess: 'Successfully added user to roster',
    rosterUpdateSuccess: 'Successfully updated user details',
    rosterTransferSuccess: 'Successfully transferred user to the school roster',
    rosterDeactivateSuccess: (deleteText = 'deactivate'): string => `Successfully ${deleteText}d the user from the school roster`,
    rosterActivateSuccess: 'Successfully activated the user to the school roster',

    safetyCommitteeMinuteSaveSuccess: 'Successfully saved the minute',
    safetyCommitteeMinuteDeactivateSuccess: 'Successfully deactivated the minute',
    safetyCommitteeMinuteActivateSuccess: 'Successfully activated the minute',

    drillRecordMinuteSaveSuccess: 'Successfully saved the drill results record',
    drillRecordMinuteDeactivateSuccess: 'Successfully deactivated the drill results record',
    drillRecordMinuteActivateSuccess: 'Successfully activated the drill results record',

    cohortSaveSuccess: 'Successfully saved the cohort record',

    trainingSaveSuccess: 'Successfully saved the training record',
    trainingDeactivateSuccess: 'Successfully deactivated the training record',
    trainingActivateSuccess: 'Successfully activated the training record',

    bellScheduleSaveSuccess: 'Successfully saved the bell schedules',
    bellScheduleDeleteSuccess: 'Successfully deleted the bell schedules',

    calendarUpdateSuccess: 'Calendar updated successfully',
    calendarUpdateError: 'Failed to update calendar',

    emergencyNumberCreateSuccess: 'Successfully added emergency number',
    emergencyNumberUpdateSuccess: 'Successfully updated emergency number',
    emergencyNumberDeactivateSuccess: 'Successfully deactivated the emergency number',
    emergencyNumberActivateSuccess: 'Successfully activated the emergency number',

    signalSaveSuccess: 'Successfully saved signal',
    signalDeleteSuccess: 'Successfully cleared signal',
    signalDeleteAllSuccess: 'Successfully cleared all signals',
    signalApplyToAllSchoolsSuccess: 'Successfully applied to all schools',

    sertRoleSaveSuccess: 'Successfully saved sert role',
    sertRoleDeleteSuccess: 'Successfully cleared sert role',
    sertRoleDeleteAllSuccess: 'Successfully cleared all sert roles',
    sertRoleApplyToAllSchoolsSuccess: 'Successfully applied to all schools',

    staffRoleSaveSuccess: 'Successfully saved role',
    staffRoleDeleteSuccess: 'Successfully cleared role',
    staffRoleDeleteAllSuccess: 'Successfully cleared all roles',

    staffPositionSaveSuccess: 'Successfully saved title',
    staffPositionDeleteSuccess: 'Successfully cleared title',
    staffPositionDeleteAllSuccess: 'Successfully cleared all title',
    staffPositionApplyToAllSchoolsSuccess: 'Successfully applied to all schools',

    sertTeamSaveSuccess: (shortTerm = 'sert') => `Successfully saved ${shortTerm} team`,
    sertAutoGenerateTeamSuccess: (shortTerm = 'sert') => `Successfully auto generated ${shortTerm} team`,

    mapSaveSuccess: 'Successfully saved the map',
    mapDeactivateSuccess: 'Successfully deactivated the map',
    mapActivateSuccess: 'Successfully activated the map',
    mapTypeUpdateSuccess: 'Successfully updated the map types of all the maps',

    lawSaveSuccess: 'Successfully saved the law & regulation',
    lawFileDeleteSuccess: 'Successfully deleted the law & regulation file',

    resourceSaveSuccess: 'Successfully saved the resource',

    displayTermsSaveSuccess: 'Display terms saved successfully',

    safetyStarSaveSuccess: 'Successfully saved the safety star',
    safetyStarDeactivateSuccess: 'Successfully deactivated the safety star',
    safetyStarActivateSuccess: 'Successfully activated the safety star',

    LocationActivateSuccess: 'Successfully activated the location',
    LocationDeactivateSuccess: 'Successfully deactivated the location',
    LocationUpdateSuccess: 'Successfully updated the location',
    LocationCreateSuccess: 'Successfully created the location',
};
