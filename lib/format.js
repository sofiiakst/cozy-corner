// Σταθερή ζώνη ώρας: ο server και ο browser γράφουν την ίδια ημερομηνία.
const date = new Intl.DateTimeFormat("el-GR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Athens",
});

export const formatDate = (iso) => date.format(new Date(iso));

const time = new Intl.DateTimeFormat("el-GR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Athens",
});

export const formatTime = (iso) => time.format(new Date(iso));
