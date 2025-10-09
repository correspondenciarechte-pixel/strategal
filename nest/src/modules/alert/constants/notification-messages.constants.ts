export const NotificationMessages = {
  TASK_ASSIGNED: (taskTitle: string) => `Se le ha asignado la tarea: ${taskTitle}`,
  TASK_SENT_TO_REVIEW: (taskTitle: string) => `La tarea "${taskTitle}" ha sido enviada a revisión`,
  CASE_FILE_ASSIGNED: (caseNumber: string) => `Se le ha asignado el expediente ${caseNumber}`,
  
  EMAIL_SUBJECTS: {
    TASK_ASSIGNED: 'Asignación de Tarea - Strategal',
    TASK_REVIEW: 'Tarea Enviada a Revisión - Strategal',
    CASE_FILE_ASSIGNED: 'Asignación de Expediente - Strategal',
  },
  
  EMAIL_TEMPLATES: {
    TASK_ASSIGNED: (userName: string, taskTitle: string) => 
      `Estimado abogado ${userName}, se le ha asignado la tarea "${taskTitle}". Revise su panel para más detalles.`,
    TASK_REVIEW: (userName: string, taskTitle: string) => 
      `Estimado abogado ${userName}, la tarea "${taskTitle}" ha sido enviada a revisión. Revise su panel para más detalles.`,
    CASE_FILE_ASSIGNED: (userName: string, caseNumber: string) => 
      `Estimado abogado ${userName}, se le ha asignado el expediente ${caseNumber}. Revise su panel para más detalles.`,
  }
};
