"use strict";
const $ = (selector) => document.querySelector(selector);
const skills = course.flatMap((stage) => stage.skills);
const skillById = new Map(skills.map((item) => [item.id, item]));
const skill = (id) => skillById.get(id);
const safe = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const local = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
const today = () => local(new Date());
const dayNumber = (d) => Date.parse(d + "T00:00:00Z") / 86400000;
const display = (d) => d.split("-").reverse().join("/");
const empty = () => ({ version: 1, days: {}, learning: [], checks: [] });
const key = "nhat-ky-ai-v1";
const levels = [
  "Chưa biết bắt đầu.",
  "Làm được khi có hướng dẫn.",
  "Tự làm được bài quen và giải thích được.",
  "Sau ít nhất 7 ngày kể từ lần tự làm được, tự giải được một bài biến thể và giải thích vì sao cách làm đúng.",
];
// Each saved or imported snapshot is immutable. Index it once per snapshot.
const histories = new WeakMap();
function history(id, data = state) {
  if (!histories.has(data)) {
    const groups = new Map();
    for (const check of data.checks) {
      if (!groups.has(check.skill)) groups.set(check.skill, []);
      groups.get(check.skill).push(check);
    }
    for (const records of groups.values())
      records.sort((a, b) => a.date.localeCompare(b.date));
    histories.set(data, groups);
  }
  return histories.get(data).get(id) || [];
}
const latest = (id) => history(id).at(-1);
const due = (id) =>
  latest(id)?.level === 2 &&
  dayNumber(today()) - dayNumber(latest(id).date) >= 7;
function validate(data) {
  const date = (d) =>
    typeof d === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(dayNumber(d)) &&
    new Date(dayNumber(d) * 86400000).toISOString().slice(0, 10) === d &&
    d <= today();
  const ids = (xs) =>
    Array.isArray(xs) &&
    xs.every((id) => skill(id)) &&
    new Set(xs).size === xs.length;
  if (
    data?.version !== 1 ||
    !data.days ||
    typeof data.days !== "object" ||
    Array.isArray(data.days) ||
    !ids(data.learning) ||
    !Array.isArray(data.checks)
  )
    return false;
  if (
    !Object.entries(data.days).every(
      ([d, x]) =>
        date(d) &&
        x &&
        ids(x.skills) &&
        typeof x.note === "string" &&
        (x.minutes === null ||
          (Number.isSafeInteger(x.minutes) && x.minutes >= 0)),
    )
  )
    return false;
  if (
    !data.checks.every(
      (x) =>
        x &&
        skill(x.skill) &&
        date(x.date) &&
        Number.isInteger(x.level) &&
        x.level >= 0 &&
        x.level <= 3 &&
        typeof x.note === "string" &&
        typeof x.variant === "string",
    )
  )
    return false;
  return skills.every((s) => {
    let first;
    return history(s.id, data).every((x) => {
      if (x.level === 2) first ??= dayNumber(x.date);
      return (
        x.level !== 3 ||
        Boolean(x.variant.trim() && dayNumber(x.date) - first >= 7)
      );
    });
  });
}
let state = empty(),
  page = "today",
  month = today().slice(0, 7),
  filter = "Tất cả",
  openStage = 0,
  timer;
function notify(msg) {
  const notice = $("#notice");
  ($("dialog").open ? $("dialog") : document.body).append(notice);
  notice.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#notice").textContent = ""), 5000);
}
try {
  const raw = localStorage.getItem(key);
  if (raw) {
    const data = JSON.parse(raw);
    if (!validate(data)) throw Error();
    state = data;
  }
} catch {
  notify("Không đọc được nhật ký đã lưu. Hãy khôi phục từ bản sao JSON.");
}
function save(data) {
  localStorage.setItem(key, JSON.stringify(data));
  state = data;
  render();
}
function readJournal() {
  const raw = localStorage.getItem(key);
  const data = raw === null ? empty() : JSON.parse(raw);
  if (!validate(data)) throw Error("Invalid journal");
  return data;
}
function syncJournal() {
  try {
    state = readJournal();
    render();
  } catch {
    notify("Không đọc được dữ liệu đã lưu. Hãy khôi phục từ bản sao JSON.");
  }
}
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null) syncJournal();
});
async function change(update, { matches, replace } = {}) {
  const write = () => {
    const data = replace || readJournal();
    if (matches && !matches(data)) {
      notify(
        "Bản ghi đã thay đổi ở tab khác. Hãy mở lại bản ghi trước khi sửa.",
      );
      return false;
    }
    update(data);
    histories.delete(data);
    if (!validate(data)) {
      notify(
        "Kiểm tra lại ngày, bài biến thể và điều kiện mức 3 trong lịch sử.",
      );
      return false;
    }
    save(data);
    return true;
  };
  try {
    return navigator.locks
      ? await navigator.locks.request(key, write)
      : write();
  } catch {
    notify(
      "Chưa lưu được nhật ký. Hãy kiểm tra bộ nhớ trình duyệt hoặc nhập lại bản sao.",
    );
    return false;
  }
}
function modal(html) {
  $("#modal").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
const button = (label, action, id = "", cls = "") =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '" data-id="' +
  safe(id) +
  '">' +
  label +
  "</button>";
function weekStrip(d) {
  const monday = new Date(d + "T12:00:00");
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const dates = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + i);
    return local(date);
  });
  const recorded = dates.filter((date) => state.days[date]).length;
  return `<section class="week"><div class="weekTitle"><h2>Tuần này</h2><span>${recorded}/7 ngày học</span></div><div class="weekDays">${dates
    .map((date, i) => {
      const done = Boolean(state.days[date]);
      const name = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i];
      return `<button data-action="day" data-id="${date}" class="${done ? "recorded" : ""} ${date === d ? "current" : ""}" aria-label="${display(date)}, ${done ? "đã điểm danh" : "chưa điểm danh"}" ${date > d ? "disabled" : ""}><small>${name}</small><b>${Number(date.slice(-2))}</b><span>${done ? "✓" : date === d ? "•" : "·"}</span></button>`;
    })
    .join("")}</div></section>`;
}
function todayPage() {
  const d = today();
  const next =
    state.learning.map(skill).find((s) => (latest(s.id)?.level ?? -1) < 2) ||
    skills.find((s) => latest(s.id)?.level < 2) ||
    skills.find((s) => (latest(s.id)?.level ?? -1) < 2);
  const stage = course.find((c) => c.skills.includes(next));
  const previous = next && latest(next.id);
  const reviews = skills.filter((s) => due(s.id)).sort(reviewOrder);
  const entries = Object.keys(state.days).sort().reverse().slice(0, 5);
  const dateLabel = new Intl.DateTimeFormat("vi", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  return `<div class="heading"><h1>Hôm nay</h1><time>${dateLabel}</time></div>
 <div class="daily"><section class="attendance"><div class="eyebrow">ĐIỂM DANH</div><h2>${state.days[d] ? "Đã ghi nhận ngày học" : "Ghi lại ngày học hôm nay"}</h2>
 <p>${state.days[d] ? "Bạn có thể bổ sung kỹ năng, thời gian và ghi chú." : "Một lần bấm để lưu ngày học vào nhật ký."}</p>
 ${state.days[d] ? button("Sửa nhật ký hôm nay →", "day", d, "lime") : button("✓ &nbsp; Điểm danh hôm nay", "attend", "", "lime")}</section>${weekStrip(d)}</div>
 <div class="grid"><section class="card focus"><small>HỌC TIẾP</small><h2>${next ? safe(next.name) : "Đã tự làm được tất cả kỹ năng"}</h2>
 ${next ? `<p>${safe(next.learn)}</p>${previous ? `<p class="last-check"><b>Lần tự kiểm ${display(previous.date)} · Mức ${previous.level}</b><br>${safe(previous.note || levels[previous.level])}</p>` : ""}<small>${safe(stage.title)}</small><br>${button("Mở bài tự kiểm →", "check", next.id, "primary")}` : ""}</section>
 <section class="card"><div class="icon violet">↻</div><h2>Nên ôn lại</h2>${reviews.length ? reviews.map((s) => button(safe(s.name) + " →", "check", s.id)).join(" ") : "<p>Chưa có kỹ năng đến hạn ôn.</p><small>Kỹ năng đạt mức 2 sẽ xuất hiện ở đây sau 7 ngày.</small>"}</section></div>
 <section class="card journal"><div class="heading"><h2>Nhật ký gần đây</h2>${button("+ Bổ sung ngày học", "day", d)}</div>${
   entries.length
     ? entries
         .map((date) => {
           const x = state.days[date];
           return `<button class="entry" data-action="day" data-id="${date}"><b>${display(date)}</b><span>${safe(x.skills.map((id) => skill(id).name).join(", ") || "Đã điểm danh")}${x.note ? `<small>${safe(x.note)}</small>` : ""}</span><em>${x.minutes === null ? "" : x.minutes + " phút"} ›</em></button>`;
         })
         .join("")
     : "<p>Chưa có ngày học nào được ghi lại.</p>"
 }</section>`;
}
function road() {
  return (
    '<h1>Lộ trình</h1><input id="search" type="search" aria-label="Tìm kỹ năng" placeholder="Tìm kỹ năng trong 7 chặng…"><p id="matches" role="status"></p>' +
    course
      .map(
        (c, i) =>
          '<details class="card" ' +
          (openStage === i ? "open" : "") +
          ' data-stage="' +
          i +
          '"><summary><span class="num">' +
          String(i + 1).padStart(2, "0") +
          "</span> " +
          safe(c.title) +
          " <small>" +
          c.skills.filter((s) => latest(s.id)?.level >= 2).length +
          "/" +
          c.skills.length +
          " tự làm được</small></summary>" +
          c.skills
            .map(
              (s) =>
                "<article><small>" +
                statusText(s.id) +
                "</small><h3>" +
                safe(s.name) +
                "</h3><p><b>Cần học</b> · " +
                safe(s.learn) +
                "</p><p><b>Tự kiểm</b> · " +
                safe(s.test) +
                "</p>" +
                button(
                  state.learning.includes(s.id)
                    ? "Bỏ đánh dấu đang học"
                    : "Đánh dấu đang học",
                  "learn",
                  s.id,
                ) +
                " " +
                button("Ghi kết quả tự kiểm", "check", s.id) +
                "</article>",
            )
            .join("") +
          "<article><h3>Tự kiểm cuối chặng</h3>" +
          safe(c.exam) +
          "</article></details>",
      )
      .join("")
  );
}
function statusText(id) {
  return latest(id)
    ? "Mức " + latest(id).level + (due(id) ? " · Cần ôn" : "")
    : (state.learning.includes(id) ? "Đang học · " : "") + "Chưa tự kiểm";
}
function day(d) {
  const x = state.days[d] || { skills: [], minutes: null, note: "" };
  modal(
    '<h2>Nhật ký ngày học</h2><form id="dayform"><label>Ngày học<input required type="date" name="date" max="' +
      today() +
      '" value="' +
      d +
      '"></label><fieldset><legend>Kỹ năng đã học</legend>' +
      course
        .map(
          (c) =>
            "<details " +
            (c.skills.some((s) => x.skills.includes(s.id)) ? "open" : "") +
            "><summary>" +
            safe(c.title) +
            "</summary>" +
            c.skills
              .map(
                (s) =>
                  '<label><input type="checkbox" name="skills" value="' +
                  s.id +
                  '" ' +
                  (x.skills.includes(s.id) ? "checked" : "") +
                  "> " +
                  safe(s.name) +
                  "</label>",
              )
              .join("") +
            "</details>",
        )
        .join("") +
      '</fieldset><label>Số phút học<input type="number" min="0" name="minutes" value="' +
      (x.minutes ?? "") +
      '"></label><label>Hôm nay mình tự làm được gì?<textarea name="note">' +
      safe(x.note) +
      '</textarea></label><button class="primary">Lưu nhật ký</button></form>',
  );
  const original = JSON.stringify(state.days[d]);
  const form = $("#dayform");
  let dirty = false;
  form.addEventListener("input", (e) => {
    if (e.target.name !== "date") dirty = true;
  });
  form.date.onchange = () => {
    const selected = form.date.value;
    if (!selected || selected > today()) return;
    if (dirty && !confirm("Bỏ thay đổi chưa lưu để mở ngày khác?")) {
      form.date.value = d;
      return;
    }
    day(selected);
  };
  $("#dayform").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (
      await change(
        (data) =>
          (data.days[d] = {
            skills: f.getAll("skills"),
            minutes: f.get("minutes") === "" ? null : Number(f.get("minutes")),
            note: f.get("note"),
          }),
        { matches: (data) => JSON.stringify(data.days[d]) === original },
      )
    )
      $("dialog").close();
  };
}
function check(id, index = -1) {
  const s = skill(id),
    x = state.checks[index] || { date: today(), note: "", variant: "" };
  modal(
    "<small>TỰ KIỂM KỸ NĂNG</small><h2>" +
      safe(s.name) +
      "</h2><p>" +
      safe(s.test) +
      '</p><form id="assessment"><label>Ngày tự kiểm<input required type="date" name="date" max="' +
      today() +
      '" value="' +
      x.date +
      '"></label><fieldset><legend>Kết quả</legend>' +
      levels
        .map(
          (l, i) =>
            '<label><input required type="radio" name="level" value="' +
            i +
            '" ' +
            (x.level === i ? "checked" : "") +
            "> <b>Mức " +
            i +
            "</b> — " +
            l +
            "</label>",
        )
        .join("") +
      '</fieldset><label>Minh chứng<input name="note" value="' +
      safe(x.note) +
      '"></label><label>Bài biến thể đã giải (bắt buộc ở mức 3)<input name="variant" value="' +
      safe(x.variant) +
      '"></label><button class="primary">Lưu kết quả</button></form><h3>Lịch sử tự kiểm</h3>' +
      (history(id)
        .slice()
        .reverse()
        .map(
          (h) =>
            "<p>" +
            display(h.date) +
            " · Mức " +
            h.level +
            " " +
            safe(h.note) +
            " " +
            safe(h.variant) +
            " " +
            button("Sửa", "edit", state.checks.indexOf(h)) +
            "</p>",
        )
        .join("") || "<p>Chưa tự kiểm</p>"),
  );
  const form = $("#assessment");
  const openedChecks = state.checks;
  $("#modal")
    .querySelectorAll('[data-action="edit"]')
    .forEach((button) => {
      const index = Number(button.dataset.id);
      button.onclick = (e) => {
        e.stopPropagation();
        if (
          JSON.stringify(openedChecks[index]) !==
          JSON.stringify(state.checks[index])
        ) {
          check(id);
          notify("Lịch sử đã cập nhật. Hãy chọn lại lần tự kiểm cần sửa.");
        } else check(id, index);
      };
    });
  function eligible() {
    const radio = form.querySelector('[value="3"][type=radio]');
    radio.disabled = !state.checks.some(
      (h, i) =>
        i !== index &&
        h.skill === id &&
        h.level === 2 &&
        dayNumber(form.date.value) - dayNumber(h.date) >= 7,
    );
    if (radio.disabled) radio.checked = false;
    form.variant.required = radio.checked;
    form.variant.parentElement.hidden = !radio.checked;
  }
  form.onchange = eligible;
  eligible();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const item = {
      skill: id,
      date: form.date.value,
      level: Number(form.level.value),
      note: form.note.value,
      variant: form.variant.value,
    };
    if (
      await change(
        (data) => {
          if (index < 0) data.checks.push(item);
          else data.checks[index] = item;
        },
        {
          matches: (data) =>
            index < 0 ||
            JSON.stringify(x) === JSON.stringify(data.checks[index]),
        },
      )
    ) {
      check(id);
      notify("Đã lưu kết quả tự kiểm.");
    }
  };
}
const filters = ["Tất cả", "Chưa học", "Đang học", "Cần ôn", "Đã tự làm được"];
function reviewOrder(a, b) {
  return latest(a.id).date.localeCompare(latest(b.id).date);
}
function progress() {
  const first = new Date(month + "-01T12:00:00"),
    n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const diffs = skills.flatMap((s) => {
    const h = history(s.id),
      prev = h.filter((x) => x.date.slice(0, 7) < month).at(-1),
      end = h.filter((x) => x.date.startsWith(month)).at(-1);
    return end && prev?.level !== end.level
      ? [
          "<p>" +
            safe(s.name) +
            " · " +
            (prev ? "Mức " + prev.level : "Mới tự kiểm") +
            " → mức " +
            end.level +
            "</p>",
        ]
      : [];
  });
  const loggedSkills = new Set(
    Object.values(state.days).flatMap((day) => day.skills),
  );
  const subset = skills.filter((s) => {
    const id = s.id,
      level = latest(id)?.level;
    return [
      true,
      !state.learning.includes(id) &&
        level === undefined &&
        !loggedSkills.has(id),
      (state.learning.includes(id) ||
        level !== undefined ||
        loggedSkills.has(id)) &&
        !(level >= 2),
      due(id),
      level >= 2,
    ][filters.indexOf(filter)];
  });
  return (
    '<h1>Tiến bộ</h1><div class="stats">' +
    [
      [
        Object.keys(state.days).filter((d) => d.startsWith(month)).length,
        "Ngày học trong tháng",
      ],
      [
        skills.filter((s) => latest(s.id)?.level >= 2).length,
        "Kỹ năng hiện đạt mức 2+",
      ],
      [
        skills.filter((s) => latest(s.id)?.level === 3).length,
        "Kỹ năng hiện đạt mức 3",
      ],
    ]
      .map(
        ([v, l]) =>
          '<section class="card"><strong>' +
          v +
          "</strong><p>" +
          l +
          "</p></section>",
      )
      .join("") +
    '</div><div class="grid"><section class="card"><div class="heading"><h2>Lịch học</h2><input aria-label="Chọn tháng" id="month" type="month" value="' +
    month +
    '"></div><div class="calendar">' +
    ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
      .map((t) => "<small>" + t + "</small>")
      .join("") +
    "<i></i>".repeat((first.getDay() + 6) % 7) +
    Array.from({ length: n }, (_, i) => {
      const d = month + "-" + String(i + 1).padStart(2, "0");
      return (
        '<button class="' +
        (state.days[d] ? "recorded " : "") +
        (d === today() ? "current" : "") +
        '" aria-label="' +
        display(d) +
        (state.days[d] ? ", đã điểm danh" : "") +
        '" ' +
        (d > today() ? "disabled" : "") +
        ' data-action="day" data-id="' +
        d +
        '">' +
        (i + 1) +
        (state.days[d] ? " ✓" : "") +
        "</button>"
      );
    }).join("") +
    '</div></section><section class="card"><h2>So với đầu tháng</h2>' +
    (diffs.join("") ||
      "<p>" +
        (state.checks.some((x) => x.date.startsWith(month))
          ? "Các mức tự kiểm giữ nguyên."
          : "Chưa có dữ liệu tự kiểm trong tháng.") +
        "</p>") +
    '</section></div><section class="card"><h2>Kỹ năng</h2><select aria-label="Lọc kỹ năng" id="filter">' +
    filters
      .map(
        (f) =>
          "<option " + (f === filter ? "selected" : "") + ">" + f + "</option>",
      )
      .join("") +
    "</select>" +
    (subset
      .map(
        (s) =>
          "<article>" +
          button(safe(s.name), "check", s.id) +
          " · " +
          statusText(s.id) +
          "</article>",
      )
      .join("") || "<p>Chưa có kỹ năng phù hợp.</p>") +
    "</section>"
  );
}
function render() {
  const query = $("#search")?.value;
  $("#main").innerHTML = { today: todayPage, road, progress }[page]();
  document
    .querySelectorAll("nav button")
    .forEach((b) =>
      b.setAttribute(
        "aria-current",
        b.dataset.page === page ? "page" : "false",
      ),
    );
  if (query && $("#search")) {
    $("#search").value = query;
    $("#search").dispatchEvent(new Event("input", { bubbles: true }));
  }
  if ($("#month"))
    $("#month").onchange = (e) => {
      if (e.target.value) {
        month = e.target.value;
        render();
      }
    };
  if ($("#filter"))
    $("#filter").onchange = (e) => {
      filter = e.target.value;
      render();
    };
}
const foldText = (value) =>
  value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
document.addEventListener("input", (e) => {
  if (e.target.id !== "search") return;
  const query = foldText(e.target.value.trim());
  let count = 0;
  document.querySelectorAll("[data-stage]").forEach((group) => {
    const rows = [...group.querySelectorAll("article")];
    const exam = rows.pop();
    let found = 0;
    rows.forEach((row) => {
      row.hidden = !foldText(row.querySelector("h3").textContent).includes(
        query,
      );
      if (!row.hidden) found++;
    });
    exam.hidden = Boolean(query);
    group.hidden = !found;
    group.open = query ? found > 0 : Number(group.dataset.stage) === openStage;
    count += found;
  });
  $("#matches").textContent = query
    ? count
      ? count + " kỹ năng phù hợp"
      : "Chưa tìm thấy kỹ năng phù hợp."
    : "";
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { page: p, action, id } = b.dataset;
  if (p) {
    page = p;
    render();
    window.scrollTo(0, 0);
  }
  if (
    action === "attend" &&
    (await change(
      (data) =>
        (data.days[today()] ??= { skills: [], minutes: null, note: "" }),
    ))
  )
    notify("Đã điểm danh hôm nay.");
  if (action === "day") day(id);
  if (action === "check") check(id);
  if (action === "learn") {
    openStage = course.findIndex((c) => c.skills.includes(skill(id)));
    change((data) => {
      if (data.learning.includes(id))
        data.learning = data.learning.filter((item) => item !== id);
      else data.learning.unshift(id);
    });
  }
});
$("#close").onclick = () => $("dialog").close();
$("#export").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "nhat-ky-" + today() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
$("#import").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!validate(data)) throw Error();
    if (
      confirm("Thay toàn bộ nhật ký hiện có bằng dữ liệu trong bản sao này?")
    ) {
      if (await change(() => {}, { replace: data }))
        notify("Đã nhập bản sao JSON.");
    }
  } catch {
    notify(
      "Không nhập được bản sao. Hãy kiểm tra định dạng JSON và dữ liệu nhật ký.",
    );
  } finally {
    e.target.value = "";
  }
};
render();
