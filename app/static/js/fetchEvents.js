export async function fetchEvents() {
  const res = await fetch("./data/events.json");
  return await res.json();
}
