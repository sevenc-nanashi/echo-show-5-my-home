<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import type { Week } from "./types";
const now = ref(new Date());
const data = ref<Week>();
const error = ref(false);
const silk = ref(navigator.userAgent.toLowerCase().includes("silk"));
const playing = ref(false);
const time = (d: Date) =>
  d.toLocaleTimeString("ja-JP", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" });
const date = computed(() =>
  now.value.toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "long",
  }),
);
const today = computed(() => now.value.toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }));
const days = computed(() => {
  const start = new Date(`${today.value}T00:00:00+09:00`).getTime();
  const events = data.value?.date === today.value ? data.value.events : [];
  return Array.from({ length: 7 }, (_, index) => {
    const from = start + index * 86400000;
    const to = from + 86400000;
    const scheduled = events.filter((e) => Date.parse(e.start) < to && Date.parse(e.end) > from);
    return {
      date: from,
      title:
        index === 0
          ? "今日の予定"
          : new Date(from).toLocaleDateString("ja-JP", {
              timeZone: "Asia/Tokyo",
              month: "long",
              day: "numeric",
              weekday: "long",
            }),
      scheduled: scheduled.length,
      events: scheduled.filter((e) => Date.parse(e.end) > now.value.getTime()),
    };
  }).filter((day, index) => index === 0 || day.events.length > 0);
});
let busy = false;
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    const response = await fetch("/api/week", { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error();
    data.value = await response.json();
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    busy = false;
  }
}
function resume() {
  if (!document.hidden) void refresh();
}
function onPlaying(e: Event) {
  if (e.target instanceof HTMLAudioElement) playing.value = true;
}
let tick: ReturnType<typeof setInterval>;
let poll: ReturnType<typeof setInterval>;
onMounted(() => {
  void refresh();
  tick = setInterval(() => {
    const before = today.value;
    now.value = new Date();
    if (before !== today.value) void refresh();
  }, 1000);
  poll = setInterval(refresh, 30000);
  document.addEventListener("visibilitychange", resume);
  document.addEventListener("playing", onPlaying, true);
  window.addEventListener("focus", resume);
});
onUnmounted(() => {
  clearInterval(tick);
  clearInterval(poll);
  document.removeEventListener("visibilitychange", resume);
  document.removeEventListener("playing", onPlaying, true);
  window.removeEventListener("focus", resume);
});
</script>
<template>
  <main>
    <aside>
      <p class="date">{{ date }}</p>
      <time class="clock">{{ time(now) }}</time>
      <footer>
        <p v-if="error" role="status">接続できません · 再接続中</p>
        <p v-if="data">取得 {{ time(new Date(data.fetchedAt)) }}</p>
        <p v-if="silk && !playing">画面をタップして常時表示</p>
      </footer>
    </aside>
    <div class="agenda" role="region" aria-label="1週間の予定">
      <section v-for="day in days" :key="day.date" :aria-label="day.title">
        <header>
          <h1>{{ day.title }}</h1>
          <span>{{ day.events.length }}件</span>
        </header>

        <article
          v-for="event in day.events"
          :key="event.id"
          :class="{ active: !event.allDay && Date.parse(event.start) <= now.getTime() }"
        >
          <div class="hours">
            {{ event.allDay ? "終日" : time(new Date(event.start))
            }}<small v-if="!event.allDay">{{ time(new Date(event.end)) }}</small>
          </div>
          <div>
            <h2>{{ event.title }}</h2>
            <p>
              {{ event.calendar
              }}<span v-if="!event.allDay && Date.parse(event.start) <= now.getTime()">
                · 進行中</span
              >
            </p>
          </div>
        </article>
        <p v-if="!day.events.length" class="empty">
          {{
            !data
              ? error
                ? "カレンダーに接続できません"
                : "カレンダーを取得中"
              : data.date !== today
                ? "今日の予定を取得中"
                : day.scheduled
                  ? "今日の予定は終了"
                  : "今日の予定はありません"
          }}
        </p>
      </section>
    </div>
  </main>
</template>
<style>
:root {
  font-family: "Noto Sans", "Noto Sans CJK JP", sans-serif;
  color: #243039;
  background: #f7f9fa;
  font-synthesis: none;
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
}
main {
  height: 100vh;
  display: grid;
  grid-template-columns: 35% 65%;
  padding: 32px;
  gap: 0;
}
aside {
  display: flex;
  flex-direction: column;
  padding: 16px 24px 0 0;
  border-right: 1px solid #ced8dc;
}
.date {
  font-size: 20px;
  margin: 0;
}
.clock {
  font-size: clamp(52px, 8.4vw, 96px);
  font-weight: 500;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  margin-top: 16px;
}
footer {
  margin-top: auto;
  font-size: 14px;
  color: #53636b;
}
footer p {
  margin: 8px 0;
}
section {
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 2px solid #243039;
  padding: 12px 0 18px;
}
h1 {
  font-size: 22px;
  margin: 0;
}
header span {
  color: #53636b;
}
.agenda {
  padding-left: 28px;
  overflow: auto;
  scrollbar-color: #9cabad transparent;
  min-height: 0;
}
article {
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 18px;
  padding: 20px 8px;
  border-bottom: 1px solid #d9e0e3;
}
.hours {
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}
small {
  display: block;
  font-size: 16px;
  color: #53636b;
  margin-top: 5px;
}
h2 {
  font-size: 24px;
  font-weight: 500;
  line-height: 1.4;
  margin: 0;
  overflow-wrap: anywhere;
}
article p {
  font-size: 14px;
  margin: 6px 0 0;
  color: #53636b;
}
.active {
  background: #e0efec;
  border-left: 4px solid #176858;
}
.active h2 {
  color: #145747;
}
.empty {
  font-size: 22px;
  margin-top: 48px;
}
::selection {
  background: #b4ddd3;
}
@media (max-width: 560px) {
  main {
    padding: 16px;
    grid-template-columns: 1fr;
    height: auto;
    min-height: 100vh;
  }
  aside {
    border: 0;
    padding: 0;
  }
  .clock {
    margin: 0;
  }
  footer {
    margin: 12px 0;
  }
  .agenda {
    padding: 0;
    overflow: visible;
  }
}
@media (max-height: 400px) and (min-width: 561px) {
  main {
    padding: 16px;
  }
  article {
    padding: 12px 6px;
  }
  .clock {
    font-size: 64px;
  }
}
</style>
