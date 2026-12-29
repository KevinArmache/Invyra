/** Événement sous la forme attendue par les aperçus d'invitation. */
export function previewEvent(event) {
  return {
    title: event.title,
    eventDate: event.eventDate,
    location: event.location,
    time: event.time,
    dressCode: event.dressCode,
    contactPhone: event.contactPhone,
    customMessage: event.customMessage,
  };
}
