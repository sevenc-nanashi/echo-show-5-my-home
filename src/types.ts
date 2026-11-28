export interface Event {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  calendar: string;
}
export interface Week {
  date: string;
  fetchedAt: string;
  events: Event[];
}
