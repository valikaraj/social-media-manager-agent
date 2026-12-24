# TED-Ed (@TEDEd) — YouTube Report

## Summary

TED-Ed's best results come from short animated videos about the viewer's own life (body, mind, money). Mind & psychology videos reach **2.54x** and body & health **1.69x** the views of a typical video of the same age. The weak spots are the side series (*Public Speaking 101* at **0.60x**, *Think Like A Musician* at **0.19x**) and titles that hide the topic. The audience's loudest request is to bring back the riddles (riddle comments drew **8,439 likes**), and TED-Ed posted **0 Shorts**, even though Shorts are **65 of the 75** top recent videos on its themes. Next month: more practical "what happens if…" topics, a riddle, Shorts cut from past hits, and clearer titles.

## Snapshot

| Measure | Value |
|---|---|
| Subscribers (followers) | 23,100,000 |
| Total channel views | 4,827,994,839 |
| Total videos on channel | 2,406 |
| Videos analysed | Last 50 (posted 2026-05-26 to 2026-12-22, UTC) |
| Data as of | about 2026-12-24 00:48 UTC |
| Posts per week | 1.7 |
| Format mix | 50 long videos, 0 Shorts (median length 5.8 min) |
| Median views per video | 545,306 |
| Median views per day | 6,868 |
| Median engagement rate (likes + comments per 100 views) | 1.49 |
| Posting days (UTC) | Tuesday 31 videos, Thursday 19 videos |

*Sources: public YouTube data via find_channel, get_recent_posts, get_post_comments (318 top comments on 8 videos) and search_topic (3 searches). Raw results are in* `data/`*; all calculations are in* `analysis.py`*. All times are UTC.*

![TED-Ed format mix](charts/08_channel_format.png)
**Takeaway:** all 50 recent videos are long-form (46 of 50 are 4–7 minutes). The channel has no Shorts at all.

---

## Key findings

1. **Practical "you" topics win.** Videos about your body, your mind and your money get much more reach than nature, science-gadget or history topics. *Mind & psychology* videos get **2.54x** the views of a typical video of the same age; *Body & health* gets **1.69x**.
2. **The series are the weak spot.** *Public Speaking 101* (5 videos) gets **0.60x**, and *Think Like A Musician* got **0.19x**, the lowest of all 50.
3. **Fans want the riddles back.** Riddle and "Demon of Reason" comments got **8,439 likes**, more than any other theme. The one riddle in this period got **2.0x** typical reach.
4. **No Shorts at all.** In all 3 topic searches, Shorts make up **65 of the 75** most-viewed recent videos. TED-Ed is leaving that space to other creators.
5. **More views, but fewer likes and comments per view.** Since September the typical video gets more views (**696,196** vs **386,935** before) but a lower engagement rate (**1.24** vs **2.58**).

---

## How we judged videos (fair to old and new)

Raw "views per day" makes brand-new videos look huge: a video's first days are its busiest. So each video is compared with **what a typical TED-Ed video of the same age gets** (a trend line fitted to all 50 videos). **1x = typical, 2x = twice as good, 0.5x = half.** Videos under 7 days old (*"Why does it sometimes feel impossible to wake up?"* and *"Why is it so hard to solve world hunger?"*) are too new to judge and are left out of the rankings.

![Views per day vs age](charts/02_views_per_day_vs_age.png)
**Takeaway:** most videos sit close to the "typical for age" line. Moldy food, attention span and toys are far above it; Think Like A Musician and the microphone video are far below.

---

## 1. What is working

![Strongest and weakest posts](charts/01_top_bottom_posts.png)
**Takeaway:** the top 8 are all practical or curiosity questions about everyday life; the bottom 8 are niche topics, series episodes or vague titles.

| Top videos | Views | Views/day | vs typical | Engagement |
|---|---:|---:|---:|---:|
| What happens if you accidentally eat moldy food? | 6,146,128 | 209,736 | 9.2x | 0.69 |
| 4 ways to fix your attention span | 4,979,194 | 53,919 | 8.9x | 1.19 |
| What toys have kids played with throughout history? | 3,585,898 | 16,967 | 7.4x | 0.36 |
| Why do some people have a better sense of direction than others? | 1,649,715 | 15,810 | 3.0x | 0.93 |
| What if you didn't brush your teeth for a year? | 1,437,298 | 25,969 | 2.4x | 1.25 |
| 3 things to never do with a credit card | 1,268,796 | 18,297 | 2.2x | 1.27 |
| Ever walk into a room and forget what you were doing? | 1,124,057 | 10,570 | 2.1x | 0.90 |
| The mystery behind one of the world's deadliest diseases | 1,439,697 | 70,907 | 2.0x | 0.84 |
| Can you solve the Billy Bonka riddle? *(9th, effectively tied)* | 1,243,030 | 24,710 | 2.0x | 1.08 |

**What the winners have in common**

- **They are about the viewer's own life**: food in your fridge, your focus, your teeth, your credit card, forgetting why you walked into a room.
- **The title is a question or a promise anyone gets right away.** Titles written as a question got **1.00x** typical reach vs **0.82x** for other titles (23 vs 25 videos). Titles starting with a number ("4 ways…", "3 things…") got **1.14x** vs **0.92x** (only 6 videos, so treat this as a hint). Having the educator's name in the title made almost no difference (**0.93x** with, **0.98x** without).
- **Big hits pull in casual viewers.** The top 3 videos have below-median engagement (0.69, 1.19, 0.36). That is normal for videos that reach far beyond subscribers, so it is not a problem.

![Topics](charts/03_topics.png)
**Takeaway:** mind, body and money topics get the most reach. Nature topics get the most engagement but the least reach.

| Topic group | Videos | Reach vs typical | Engagement |
|---|---:|---:|---:|
| Mind & psychology | 4 | **2.54x** | 1.06 |
| Body & health | 6 | **1.69x** | 1.07 |
| Money & society | 5 | **1.46x** | 1.28 |
| Riddles & stories | 5 | 1.13x | 1.75 |
| History & culture | 8 | 0.93x | 1.93 |
| Science & tech | 8 | 0.78x | 1.83 |
| Nature & animals | 6 | 0.67x | 2.58 |
| Public speaking series | 5 | 0.60x | 1.49 |
| Think Like A Musician | 1 | 0.19x | 2.51 |

*(Topic groups are my own labels, put on each video by hand. Small groups, so read them as direction, not exact rules.)*

---

## 2. Where the content is weak, and how to fix it

**a) The side series don't travel.**
*Public Speaking 101* videos got **0.34x to 1.27x** (median **0.60x**). The two that did fine had the broadest titles, *"How to explain something complicated"* (1.27x) and *"4 ways to tell a great story"* (1.16x). The narrow ones, *"How to effectively use visuals in your presentation"* (0.34x) and *"How to present your ideas effectively"* (0.60x), were weak. *Think Like A Musician* got 90,797 views and 434 views per day, the lowest of all 50.
**Fix:** give each series episode a stand-alone title that sounds like a life skill ("How to stop being boring when you talk"), not a course module. Leave the series name out of the title (put it in the description and a playlist).

**b) Titles that hide the topic.**
*"The magical forest realm hiding at the bottom of the ocean"* (0.31x) is about kelp forests and sea otters, but the title never says so. The comments loved it (*"Using water colour style for an underwater forest is a brilliant choice"*, 333 likes). *"Why does a microphone go eeeEEEeeeeEE?"* (0.23x after 8 days) and *"What's happening inside a pinball machine?"* (0.49x) are about objects most viewers don't care about.
**Fix:** name the thing in the title, and tie it to the viewer: "Why sea otters are secretly saving the ocean", or "Why your mic screeches (and how to stop it)".

**c) Niche nature and culture topics get a loyal crowd but little reach.**
*Nature & animals* has the highest engagement (2.58) but only 0.67x reach. *Sumo* got 0.39x, *avalanches* 0.49x and the *slow loris* 0.56x. Fans like them, but they don't reach new people.
**Fix:** keep some of these for loyal fans, but frame them with a human angle ("What would happen if you were bitten by the only venomous primate?"), the same way *moldy food* and *brushing teeth* did.

**d) Engagement rate has halved since the summer.**

![Monthly trend](charts/04_monthly_trend.png)
**Takeaway:** from September, views per video went up and the engagement rate roughly halved. (May has only 2 videos, one of them the toys hit.)

Videos from June to August had a typical engagement rate of **2.58**. From September on it is **1.24**, while typical views went *up*. Part of this is age: older videos in this set have higher engagement (correlation **0.72**), so the summer videos may simply have built up more likes over time. Even so, comments are cheap to get.
**Fix:** end each video with one concrete question for viewers (e.g. "Have you ever eaten mold by accident? Tell us below") and pin it. The riddle video, which asks viewers to solve something, got 1,138 comments, the 2nd-highest of all 50 videos (only *moldy food*, with 6,146,128 views vs 1,243,030, had more).

**e) Thumbnail promise vs. content.**
On the newest video the top comment says *"The thumbnail is kinda misleading. I thought it was about being constantly tired throughout the day…"* (598 likes).
**Fix:** check that the thumbnail and title match the exact question the video answers.

**f) Spam in the comments.**
A promo-style comment for a self-help book sits among the top comments on the newest video (125 likes). Hide or remove promo comments early so the top of the comments stays useful.

---

## 3. What the audience says

![Comment themes](charts/05_comment_themes.png)
**Takeaway:** animation praise comes up most often, but riddle requests get by far the most agreement (likes).

I read the top 318 comments on 8 videos: 4 strong (moldy food, attention span, sleep inertia, Billy Bonka riddle) and 4 weak (Think Like A Musician, sumo, kelp forest, visuals in presentations).

- **"Bring back the riddles."** The most-liked theme (17 comments, **8,439 likes**). *"i have waited years for the next riddle"* (4,705 likes); *"I wish there were more riddles, you guys haven't posted a riddle in years"* (536 likes). People asked for riddles even under unrelated videos (sumo: *"we need the riddles back"*; kelp: *"Pleeeease bring back the Demon of Reason"*).
- **They love the hand-made animation.** It came up most often (39 comments, 3,580 likes). They also clearly value that it's not AI: *"thank you ted-ed for not turning into AI slop"* (2,126 likes).
- **Students and teachers use the channel** (17 comments, 1,281 likes): *"I love how this came when i have exams"* (673 likes), and teachers wanting to use videos in class.
- **Humour in the comments shows what hit a nerve.** On moldy food: *"When groceries get so expensive TED-Ed starts teaching us how to eat mold."* (6,380 likes). On attention span, viewers joked about not being able to finish the video. Viewers also posted their own summaries (2,097 likes), which shows they want short, practical takeaways.
- **Topic requests:** "History vs" episodes, Capoeira, complex PTSD.

---

## 4. What's working for other creators right now

![Shorts vs long](charts/06_shorts_vs_long.png)
**Takeaway:** on TED-Ed's own themes, 65 of the 75 most-viewed recent videos by other creators are Shorts. TED-Ed's last 50 posts include none.

Three searches (top 25 most-viewed videos from the last 90 days, any creator):

| Search | Shorts in top 25 | Median views | Median length |
|---|---:|---:|---:|
| "what happens to your body science explained" | 23 | 2,274,651 | 68 s |
| "how to focus brain psychology tips" | 21 | 253,670 | 54 s |
| "history explained animated" | 21 | 3,060,508 | 111 s |

Examples that match TED-Ed's strengths:
- **Body:** "What happens to your body if you do a one-minute plank every day?" (Eureka, 2,556,324 views); "Your body on adrenaline" (1,381,998); "What Alcohol Does Inside Your Body in the First Hour" (1,077,114).
- **Long animated explainers still win too:** Kurzgesagt's "Dying Is Complicated" (14 min, 7,522,599 views).
- **History/myth:** "Why Is Pink For Girls? It Wasn't Always" (3,796,228); "The Colosseum Could Lift a Lion Through Its Floor" (1,788,021); "My Favorite Greek Myths [No AI]" (21-min compilation, 3,502,118). "No AI" in the title is a selling point, which matches what TED-Ed's own commenters praise.
- **Focus:** interactive "focus test" Shorts are common in the top 25.

---

## 5. New post ideas

Based on what wins on the channel (practical body, mind and money questions) and what is popular elsewhere. Each idea has a suggested format.

| # | Idea | Format | Why (from the data) |
|---|---|---|---|
| 1 | What happens to your body after one alcoholic drink? | **Long** (5–6 min) + a 60 s Short cut-down | Body & health reach 1.69x; "What Alcohol Does Inside Your Body in the First Hour" got 1,077,114 views in search |
| 2 | What happens if you eat expired food? | **Long** (5–6 min) | Direct follow-up to moldy food (9.2x, 6,146,128 views) |
| 3 | Why can't you stop scrolling? | **Long** (5–6 min) | Mind & psychology reach 2.54x; attention span got 8.9x |
| 4 | Why do you forget names right after you hear them? | **Long** (5–6 min) | Same idea as "walk into a room and forget" (2.1x) |
| 5 | New riddle: "Demon of Reason" return | **Long** (riddle format) + a "Can you solve this?" Short teaser | Riddle comments got 8,439 likes; last riddle got 2.0x and 1,138 comments |
| 6 | What happens to your body when you're scared? | **Short** (45–60 s) | "Your body on adrenaline" Short got 1,381,998 views in search |
| 7 | 3 money mistakes almost everyone makes in their 20s | **Long** (5–6 min) | Credit card video 2.2x; numbered titles 1.14x vs 0.92x |
| 8 | Why is pink for girls? | **Short** (60–90 s) | "Why Is Pink For Girls? It Wasn't Always" got 3,796,228 views in search |
| 9 | Greek myths compilation, hand-animated, "no AI" | **Long** compilation (20+ min) | "My Favorite Greek Myths [No AI]" got 3,502,118 views; "not AI" praise got 2,129 likes in TED-Ed comments |
| 10 | "One surprising fact" clips from moldy food, attention span, teeth, sense of direction | **Shorts** (45–60 s each), linking to the full video | These 4 videos reached 9.2x, 8.9x, 2.4x and 3.0x |

---

## 6. When to post

![Performance by weekday](charts/07_weekday.png)
**Takeaway:** Tuesday and Thursday perform about the same. Thursday has slightly more views per day, Tuesday a slightly higher engagement rate, and on the age-fair measure they are nearly equal.

| Day (UTC) | Videos | Median views/day | Median engagement | Age-adjusted views |
|---|---:|---:|---:|---:|
| Tuesday | 31 | 6,727 | 1.68 | 0.92x |
| Thursday | 19 | 7,253 | 1.41 | 0.96x |

- Every video went out at **15:00 or 16:00 UTC**. The switch to 16:00 UTC began on 2026-11-03, which lines up with the end of US summer time, so it looks like the same local time in New York.
- No other days or times were tried, so the data can't say whether they'd be better. **Keep Tue/Thu for long videos.** If you want to test, put the new Shorts on other days (Mon/Wed/Fri).

---

## 7. 30-day plan (starts 2026-12-29)

Keep long videos on **Tue/Thu at 16:00 UTC**. Add **3 Shorts a week** (Mon/Wed/Fri, 16:00 UTC) cut from existing videos.

| Week | Long videos (Tue / Thu, 16:00 UTC) | Shorts (Mon / Wed / Fri, 16:00 UTC) | Other actions |
|---|---|---|---|
| **1** (Dec 29, Dec 31) | Tue: *What happens if you eat expired food?* · Thu: *Why can't you stop scrolling?* | Moldy food fact · Attention span tip · Teeth fact | Pin a viewer question on every new video. Remove promo/spam comments. |
| **2** (Jan 5, Jan 7) | Tue: **New riddle** (announce it in a Community post the day before) · Thu: *3 money mistakes almost everyone makes in their 20s* | Sense of direction · Credit card tip · Riddle teaser ("Can you solve this?") | Retitle 2–3 weak videos to name the topic (e.g. kelp forest video → mention sea otters/kelp). |
| **3** (Jan 12, Jan 14) | Tue: *What happens to your body after one drink?* · Thu: *Why do you forget names right after you hear them?* | Walk-into-a-room memory fact · Toys history fact · Billy Bonka riddle clip | Next series episode: stand-alone life-skill title, series name in description only. |
| **4** (Jan 19, Jan 21) | Tue: *Greek myths compilation* (long, hand-animated, "no AI" in title) · Thu: a nature video with a clear, human title, e.g. *What would happen if you were bitten by a venomous animal you've never heard of?* | New Short: *What happens to your body when you're scared?* · New Short: *Why is pink for girls?* · Dark Disney fairy tales clip | Review the results (below) and plan next month. |

**How to tell if it worked:** compare each new video with the channel's current typical figures: **6,868 views per day** and **1.49 engagement**. Use the same age-fair comparison (re-run `analysis.py` on fresh data). Aim for:
- New long videos at or above **1x** typical for their age.
- Engagement back above **1.49** on videos with a pinned question.
- A riddle video at or above the last one's **2.0x**.
- Shorts linking viewers to the full videos. Track Shorts views separately; there is no TED-Ed Shorts baseline in this data.

---

### Files
- `charts/` – all 8 charts
- `data/channel.json`, `data/recent_posts.json`, `data/comments_*.json`, `data/search_*.json` – raw tool results
- `data/posts_enriched.csv`, `data/stats.json` – calculated figures
- `analysis_explore.py`, `analysis.py` – all calculations and charts

*Limits: 50 videos is a sample; topic groups were labelled by hand; comment themes were counted by keyword matching on the top 40 comments per video; search results show what is popular, not why.*
