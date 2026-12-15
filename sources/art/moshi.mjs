// Géométrie du gyōji déclinée en portraits, embase, expressions et gestes.
import {
  I,
  R,
  P,
  G,
  B,
  M,
  C,
  F,
  D,
  WHITE,
  S,
  H,
  NAVY,
  round,
  sin,
  cos,
  PI,
  p,
  ln,
  e,
  box,
  c,
  rect,
  at,
  mirror,
  rot,
  twin,
  op,
  clip,
  within,
  spark,
  star,
  rays,
  burst,
  heart,
  sakura,
  pad,
  wave,
  series,
  JP,
  TITLE,
  sticker,
  save
} from './core.mjs'
import { knot, tassel, bell, sushi, vein, sleeping } from './motifs.mjs'
import { phase, judgments, forPhase } from './design.mjs'
import { sequence } from './atlas.mjs'
import path from 'node:path'
const fur = '#FFDBA8',
  sh = '#E7A463',
  milk = '#FFFCF5',
  blush = '#FF8293',
  soft = '#EEDBDC',
  eyes = '#372232',
  robe = '#4149A5',
  gold = '#FBC451'
export function hat() {
  return at(
    p('M-80 32Q-75 -1 -26 -92Q7 -110 32 -112Q55 -102 96 -77L92 23Q12 56 -80 32Z', I, 9) +
      p('M-70 16L-25 -85L38 -104L23 -6Z', '#34354B') +
      p('M5 -71L42 -97L79 -77L66 -68Z', '#484963') +
      ln('M-25 -86Q20 -61 89 -68', 6, gold) +
      ln('M-72 19Q20 43 91 8', 9, gold) +
      twin(ln('M0 -10Q-4 -34 -24 -31', 6, G) + c(-24, -31, 10, G, 2.2)) +
      ln('M0 -10V-44', 6, G) +
      c(0, -47, 12, G, 2.2) +
      ln('M-78 3Q-4 18 95 -9', 22, I) +
      ln('M-78 3Q-4 18 95 -9', 12, R) +
      ln('M86 -9Q135 6 161 17M89 -4L123 50', 18, I) +
      ln('M86 -9Q135 6 161 17M89 -4L123 50', 9, R) +
      tassel(124, 48, 1, R, 4, -10) +
      tassel(161, 16, 0.91, R, 4, -25) +
      knot(83, -9, 1.08, R, 5, -12),
    108,
    -163,
    1,
    15
  )
}
export function moshiEyes(m = 'happy', isIcon = false) {
  const angry = ['angry', 'hajime', 'vexe', 'neko-punch', 'stamp'].includes(m)
  const sleep = ['sleepy', 'sleep', 'sieste', 'yawn'].includes(m),
    bored = ['bored', 'smug', 'closed'].includes(m),
    shock = m === 'surprised' || m === 'oreilles'
  const y = 5
  let gaze = shock ? 0 : m === 'faim' ? 14 : m === 'smug' ? 10 : 6
  let eye = ''
  if (m === 'laugh' || m === 'grin') {
    eye = ln('M-134 18Q-101 -38 -60 13', 15)
  } else if (sleep || m === 'blink') {
    eye = ln('M-143 1Q-112 35 -68 7M-140 6L-150 3', 11) + ln('M-132 -29Q-115 -19 -96 -29', 8, eyes)
  } else {
    let eyelid = bored ? 'M-161 -5L-40 1V76H-163Z' : angry ? 'M-171 -82L-38 -8V78H-173Z' : 'M-180 -100H-16V76H-180Z'
    let size = shock ? 58 : 54
    let jewel =
      c(-97, y, size, eyes, 8) +
      c(-97, y, size - 6, gold) +
      c(-95 + gaze, y - 9, shock ? 26 : 42, I) +
      e(-106 + gaze, y - 25, 13, 14, WHITE) +
      c(-76, y - 3, 5, WHITE) +
      p('M-113 42Q-105 48 -86 45Q-98 58 -113 42Z', H)
    if (shock) jewel = c(-97, y, 58, WHITE, 8) + c(-97, y, 23, I) + c(-102, y - 10, 7, WHITE)
    eye = within(eyelid, jewel)
    if (bored) eye += ln('M-153 -4L-44 0', 12) + ln('M-114 -35L-68 -29', 7)
    else if (angry) eye += ln('M-152 -73L-40 -9', 15) + ln('M-146 -45L-162 -49', 8)
    else
      eye += shock
        ? ln('M-131 -71Q-116 -84 -90 -80', 8)
        : ln('M-81 -69L-48 -45', 13) + p('M-131 -35Q-106 -61 -73 -33L-94 -47Q-128 -54 -145 -30Z', eyes)
    if (m === 'faim') eye += star(-96, -2, 32, 14, 5, H, 3, I)
  }
  let mouth = ''
  if (angry || shock || m === 'laugh' || m === 'grin' || m === 'faim' || m === 'yawn' || m === 'announce') {
    let d =
      shock || m === 'yawn'
        ? 'M-30 52C-29 17 29 17 30 52C38 116 -39 116 -30 52Z'
        : m === 'faim'
          ? 'M-39 37Q-20 45 0 28Q18 43 39 37Q38 88 0 88Q-40 88 -39 37Z'
          : 'M-53 40Q-20 44 0 21Q19 42 53 40C49 125 -49 125 -53 40Z'
    mouth =
      p(d, '#651B3C', 8) +
      within(d, e(4, 101, 44, 37, blush) + (shock ? '' : twin(p('M-48 38L-30 63L-19 30Z', WHITE, 3)))) +
      ln(d, 7)
  } else if (sleep) mouth = e(0, 49, 12, 8, eyes)
  else if (m === 'closed' || m === 'bored') mouth = ln('M-27 56Q0 45 27 56', 8)
  else mouth = twin(ln('M0 26Q-9 54 -30 51Q-42 51 -43 40', 8))
  let extra = ''
  if (m === 'sieste')
    extra = op(
      p('M12 30Q64 31 83 11C172 -68 238 95 124 105Q58 106 12 30Z', '#B3F5FF', 6, '#5789B9') +
        e(110, 24, 17, 10, WHITE) +
        c(147, 42, 6, WHITE),
      0.84
    )
  if (m === 'vexe') extra = vein(-51, -92, 1.47, R)
  if (m === 'faim') extra = p('M28 52Q63 38 54 74Q56 121 37 108Q29 107 34 85Z', '#9BF5FF', 5)
  return twin(at(eye, -8, 0)) + mouth + p('M-13 17Q-20 7 0 7Q20 7 13 17L4 25Q0 29 -4 25Z', '#FA8586', 4.5) + extra
}
export function moshiHead(m = 'hero', eboshi = true) {
  let d =
    'M0 -171C-85 -171 -179 -142 -211 -60C-236 -13 -264 20 -252 68Q-239 143 -131 157Q-78 168 0 169Q78 168 131 157Q239 143 252 68C264 20 236 -13 211 -60C179 -142 85 -171 0 -171Z'
  let face =
    p(d, fur, 11) +
    within(
      d,
      p('M-277 -22Q-205 25 -131 28Q-69 27 -10 -40Q0 -53 10 -40Q69 27 131 28Q205 25 277 -22L277 210H-277Z', milk) +
        twin(p('M-258 71Q-214 134 -85 141Q-40 148 0 146L0 183L-235 169Z', soft)) +
        p('M-20 -177Q-13 -87 0 -83Q14 -87 20 -177Z', sh) +
        twin(p('M-82 -173Q-64 -104 -33 -91Q-25 -98 -48 -182Z', sh)) +
        twin(p('M-214 -65Q-118 -162 -95 -126Q-86 -62 -149 -27Q-195 -4 -222 -22Z', sh))
    ) +
    ln(d, 10)
  const fold = 'M-72 -152C-112 -184 -226 -149 -237 -71C-244 -26 -192 -5 -157 -28C-106 -55 -120 -113 -88 -123'
  const upright = 'M-92 -152Q-140 -219 -188 -235Q-209 -242 -217 -211Q-235 -146 -201 -66Z'
  let ear =
    m === 'oreilles'
      ? p(upright, fur, 11) + p('M-138 -145Q-164 -191 -192 -205Q-204 -172 -193 -114Z', blush, 6)
      : p(fold, fur) +
        p('M-232 -85Q-238 -44 -188 -49Q-135 -57 -104 -109Q-155 1 -219 -34Q-247 -42 -232 -85Z', sh) +
        ln(fold, 10) +
        p('M-100 -144Q-164 -157 -208 -94Q-217 -84 -210 -109Q-180 -157 -100 -144Z', '#FFECC7')
  let cheek = twin(
    p(
      'M-204 31Q-177 17 -147 32Q-141 38 -151 40Q-185 36 -200 43Q-217 45 -204 31ZM-188 55Q-170 42 -148 46Q-141 48 -151 54L-184 66Q-196 66 -188 55ZM-173 76Q-160 62 -147 62Q-142 63 -150 71L-164 82Q-177 89 -173 76Z',
      blush
    )
  )
  return (
    (m === 'oreilles' ? twin(ear) : '') +
    face +
    (m === 'oreilles' ? '' : twin(ear)) +
    cheek +
    moshiEyes(m) +
    (eboshi ? (m === 'oreilles' ? at(rot(hat(), -15, 110, -192), -105, -25) : hat()) : '')
  )
}
export function luckyCloud() {
  let d =
    'M119 723Q72 743 75 782C1 793 -1 897 87 892C104 955 169 950 207 918C230 996 346 982 393 936C432 996 550 992 600 952Q646 964 685 946C741 996 844 966 865 929Q932 947 938 880C1005 849 963 764 909 783Q910 710 816 707Z'
  return (
    p(d, milk, 11) +
    within(
      d,
      p(
        'M15 842Q78 900 126 858Q128 929 225 887Q280 991 399 909Q537 1000 605 925Q633 943 687 915Q765 972 835 900Q933 935 916 858Q964 867 986 816V988H0Z',
        '#D9E2F8'
      )
    ) +
    ln(d, 10) +
    p(
      'M184 872C218 804 355 817 371 883C383 952 262 961 264 903C265 870 311 871 302 896C287 889 269 900 281 917C303 946 384 918 356 869Q294 785 184 872Z',
      I
    ) +
    p(
      'M613 894C643 811 799 830 778 904C759 967 664 936 693 893Q707 876 723 889Q698 890 702 910C708 935 779 924 762 881C746 844 660 846 613 894Z',
      I
    ) +
    p('M523 952C472 966 472 911 504 900Q548 885 574 932C546 899 503 898 498 924Q495 946 523 952Z', I) +
    ln('M88 839Q108 809 135 827M919 836Q892 814 878 826', 6)
  )
}
export function zabuton() {
  let d =
    'M163 677Q193 651 304 656H692Q815 630 849 684Q902 763 828 820Q791 852 669 849H311Q131 853 134 755Q123 708 163 677Z'
  return (
    p(d, D, 12) +
    within(
      d,
      p('M87 619L894 622Q880 805 524 807Q156 816 87 699Z', R) +
        p('M133 606L863 606V710Q503 819 143 719Z', '#9F243C') +
        ln('M136 748Q505 845 862 748M287 682L279 774M706 680L717 774', 10, G) +
        ln('M374 806Q401 752 447 767Q500 716 553 767Q610 755 626 806L504 839Z', 9, G) +
        ln('M431 792Q473 756 500 796Q530 750 574 792', 9, G)
    ) +
    ln(d, 10) +
    twin(c(155, 771, 17, G, 5) + tassel(139, 781, 1.45, G, 4, 21), 500)
  )
}
export function lapPaw(x, y, k = 1, a = 0) {
  const foot = 'M-67 -16C-49 -81 29 -75 59 -32Q96 17 49 58Q-25 88 -62 35Q-76 9 -67 -16Z'
  return at(
    p(foot, milk, 9) +
      within(foot, p('M-82 -1Q-39 83 64 6L64 80H-85Z', soft)) +
      ln(foot, 9) +
      pad(0, 2, 53, blush, -4) +
      ln('M-39 -54Q-17 -59 0 -52', 4, WHITE),
    x,
    y,
    k,
    a
  )
}
export function fan(k = 1) {
  let d = 'M0 -245C-102 -294 -153 -172 -83 -121C-99 -56 -28 -42 0 -61C32 -43 98 -56 83 -121C155 -181 95 -296 0 -245Z'
  return at(
    ln('M-9 57L-27 119M6 57L16 116', 16, I) +
      ln('M-9 57L-27 119M6 57L16 116', 9, R) +
      tassel(-28, 114, 1.27, R, 4, 3) +
      tassel(18, 114, 1.22, R, 4, -6) +
      p(d, G, 10) +
      at(p(d, D, 5) + within(d, p('M-92 -258H116L-98 -100Z', R)), 0, -18, 0.86) +
      box(-11, -257, 22, 63, 3, G, 5) +
      box(-12, -99, 24, 182, 6, G, 6) +
      c(0, -256, 24, G, 7) +
      e(-6, -264, 9, 5, H) +
      pad(0, -152, 67, G, -3) +
      e(0, 78, 20, 13, G, 6) +
      ln('M-80 -189Q-76 -206 -60 -209', 5, H) +
      spark(76, -218, 20, H),
    0,
    0,
    k
  )
}
export function sleeve() {
  const d = 'M-50 -45Q27 -70 75 -36Q107 -8 157 133Q202 224 155 246Q73 280 -52 188Q-84 131 -50 -45Z'
  return (
    p(d, B, 10) +
    within(
      d,
      p('M-60 -70H119V240L-54 71Z', robe) +
        wave(-55, 110, 34, G, 4, 6, 5) +
        p('M70 -72Q44 55 193 194L217 -59Z', R, 7) +
        ln('M62 -57Q23 50 177 191', 10, G) +
        ln('M-42 -54Q-14 6 4 54', 7, G)
    ) +
    ln(d, 10)
  )
}
export function bigPaw(k = 1) {
  let d = 'M-59 -23C-65 -51 -49 -74 -26 -70Q-4 -110 27 -73C61 -75 76 -32 57 -11C78 32 33 74 1 74Q-74 59 -59 -23Z'
  return at(
    p(d, milk, 9) + within(d, p('M-67 13Q-19 84 78 -4V90H-73Z', soft)) + ln(d, 9) + pad(2, -13, 58, blush),
    0,
    0,
    k
  )
}
function fist() {
  return (
    p('M11 -48Q-39 -53 -43 -3Q-43 50 7 48C41 47 48 28 35 13Q52 -1 36 -19C49 -40 31 -47 11 -48Z', milk, 9) +
    ln('M35 13Q18 8 4 13M37 -17Q21 -21 6 -17', 5)
  )
}
function kimono() {
  const d =
    'M350 384Q273 417 242 528Q198 620 202 684Q302 740 488 725Q689 753 802 674Q797 571 724 456Q697 392 649 382Z'
  return (
    p(d, B, 12) +
    within(
      d,
      p('M202 540Q469 620 789 510L778 760H203Z', NAVY) +
        twin(
          p('M337 415L389 387L541 514L493 559Z', G, 6) +
            p('M389 393L428 391L539 484L497 526Z', R, 6) +
            p('M399 390L570 447L512 503Z', milk, 5) +
            p('M414 534L459 551L379 713L324 713Z', G, 7) +
            ln('M437 540L355 714', 4) +
            p('M398 493L351 685L246 690L280 516Z', B) +
            sakura(376, 511, 28, G, 1.4, I, H),
          500
        ) +
        p('M288 518Q506 548 709 517L735 560Q469 588 263 562Z', R, 8) +
        ln('M497 589L475 737M524 601L552 738', 7)
    ) +
    twin(
      ln('M481 551Q433 593 432 642', 26, I) +
        ln('M481 551Q433 593 432 642', 14, R) +
        tassel(430, 633, 1.3, R, 4, 14),
      500
    ) +
    bell(500, 614, 1.26, 4.7) +
    knot(500, 552, 1.33, R, 5)
  )
}
function hanko() {
  return at(
    box(-33, -105, 66, 119, 26, G, 8) +
      box(-69, -31, 138, 84, 8, R, 10) +
      box(-55, -20, 110, 57, 3, D, 4, H) +
      pad(1, 7, 26, G, 8) +
      box(-83, 45, 166, 22, 4, I) +
      ln('M-67 51H64', 4, G),
    0,
    0,
    1.2
  )
}
export function throne(m = 'hero', i = 0, n = 6, motion) {
  let t = (i / n) * 2 * PI,
    dy = round(sin(t) * 5),
    tail = rot(
      p('M732 624C834 670 964 516 877 476Q842 459 850 419C877 371 971 436 937 578Q886 698 771 677Z', fur, 10) +
        ln('M851 642L824 605M897 606L865 576M928 555L893 543', 17, sh),
      sin(t) * 6,
      737,
      632
    )
  let body = kimono()
  let left = mirror(at(sleeve(), 730, 442, 1, 6), 500)
  let right = at(sleeve(), 730, 442, 1, 6)
  let headangle =
    {
      hero: -3,
      announce: 5,
      sleep: 9,
      sieste: -11,
      smug: -5,
      vexe: 3,
      stamp: 7,
      'neko-punch': -8,
      patte: 9,
      oreilles: -5,
      closed: 3,
      hajime: -5
    }[m] || 0
  if (m === 'idle') headangle += 3 * cos(t)
  let hmode = m === 'idle' ? ['hero', 'hero', 'blink', 'hero', 'yawn', 'hero'][i] : m
  let head = at(
    moshiHead(motion?.face || hmode),
    500,
    300 + dy + (['sleep', 'sieste'].includes(m) ? 30 : 0) + (motion?.nod || 0),
    1,
    headangle + (motion?.tilt || 0)
  )
  let fliparm = ['hajime', 'announce', 'vexe'].includes(m)
  let nofan = ['closed', 'stamp', 'sleep', 'sieste', 'faim', 'neko-punch', 'patte'].includes(m)
  let ax = fliparm ? 171 : 201,
    ay = (fliparm ? 330 : 442) + dy,
    angle = m === 'hajime' ? 11 : m === 'vexe' ? -11 : -8
  let held = at(fan(m === 'hajime' ? 1.09 : 1) + fist(), ax, ay, 1, angle)
  let high = at(bigPaw(), 779, 408 + dy, 1, 27)
  let extra = ''
  if (fliparm) left = rot(left, 24, 320, 480)
  if (m === 'announce') {
    right = rot(right, -28, 698, 478)
    high = at(bigPaw(), 875, 457, 1.1, 60)
    extra = spark(875, 309, 42, G, 5) + spark(939, 340, 19, H, 4)
  }
  if (m === 'vexe') {
    high = at(bigPaw(), 807, 471, 1.17, 96)
    extra = vein(881, 270, 1.7) + p('M850 355L929 303L911 363L956 368L900 397Z', G, 7)
  }
  if (m === 'hajime') {
    high = at(bigPaw(), 815, 349, 1.18, 13)
    extra = burst(881, 217, 84, 70, 7, G, 8, I, 4) + spark(822, 121, 22, R, 5)
  }
  if (nofan) held = at(mirror(fist()), 264, 554, 1.1, -40)
  if (m === 'closed') {
    high =
      ln('M293 537Q402 570 593 504M704 543Q559 564 399 501', 85, I) +
      ln('M293 537Q402 570 593 504M704 543Q559 564 399 501', 69, milk) +
      at(fist(), 401, 502, 0.84, 0) +
      at(mirror(fist()), 592, 504, 0.84, -8)
    held = ''
  }
  if (m === 'stamp') {
    held = at(hanko() + at(fist(), -12, -56, 0.97), 190, 588, 1, -11)
    high = at(bigPaw(), 793, 393, 1, -7)
    extra = ln('M131 683L53 719M195 696L187 757M253 689L304 738', 15, G) + spark(93, 620, 27, H, 6)
  }
  if (m === 'neko-punch' || m === 'patte') {
    held = at(bigPaw(), 261, 419, 1.1, -29)
    high = at(bigPaw(), m === 'patte' ? 615 : 721, 566, m === 'patte' ? 2.63 : 2.08, 11)
    extra =
      ln('M829 460L884 338M857 495L949 436M877 555L973 542', 14, G) + ln('M785 714L815 753M647 706L607 758', 16, I)
  }
  if (m === 'faim') {
    high = at(bigPaw(), 739, 570, 1.04, 60) + sushi(771, 488, 2.05, -10)
    extra = heart(868, 353, 42, P, 6, I, 18) + spark(904, 434, 33, G, 5)
  }
  if (m === 'oreilles') {
    high = at(bigPaw(), 795, 422, 1.03, 20)
    extra = twin(p('M166 152L111 73L170 85L172 27L212 137Z', H, 8), 500)
  }
  if (m === 'sieste' || m === 'sleep') {
    high = at(fist(), 734, 574, 1.22, 0)
    held = at(mirror(fist()), 271, 574, 1.22, 0)
    extra = m === 'sleep' ? sleeping(808, 315, 1.03) : sleeping(795, 240, 1.16)
  }
  if (motion) {
    // Rotation du coude, flexion du poignet et inertie de la manche cérémonielle.
    const { wrist = 0, arm = 0, wave = 0, twinkle = 1 } = motion
    left = rot(left, arm, 320, 480)
    held = rot(rot(held, wrist, ax, ay), arm, 320, 480)
    right = rot(right, wave * 0.78, 691, 476)
    high = rot(high, wave, 691, 476)
    extra = op(extra, twinkle)
  }
  let feet = twin(lapPaw(329, 691, 1.22, -31), 500)
  return luckyCloud() + zabuton() + tail + body + left + right + feet + head + held + high + extra
}
export function moshiChibi(m = 'hero', k = 1) {
  return at(moshiHead(m), 0, 0, k)
}
export function hajimeLayers(motion) {
  return {
    rays:
      rect(-250, 0, 2100, 900, G) +
      rays(525, 413, 1650, 1190, 31, F, 65, 0.02, 0.08, 2.1) +
      rays(525, 413, 1730, 1350, 84, '#FFF1C7', 38, 0.24, 0.63, 1.16),
    moshi: rot(at(throne('hajime', motion?.step || 0, 68, motion), 39, 6, 1.065), -8, 538, 422),
    shout: at(
      burst(0, 0, 417, 340, 15, I, 9, I, 56, 0.67) + burst(0, 0, 404, 325, 15, R, 9, WHITE, 56, 0.67),
      1208,
      384
    ),
    jp: rot(sticker('始め!', 1183, 374, 281, H, JP, 686, 15), -9, 1180, 492),
    fight: rot(sticker('FIGHT !', 1202, 629, 133, WHITE, TITLE, 570, 11), -9, 1180, 492)
  }
}
export function hajime() {
  return Object.values(hajimeLayers()).join('')
}
export const portraitsM = ['bored', 'happy', 'angry', 'surprised', 'smug', 'sleepy']
export function faceM(m = 'hero', onlyFace = false) {
  return at(
    moshiHead(m === 'happy' ? 'grin' : m, !onlyFace),
    247,
    onlyFace ? 256 : 298,
    0.885,
    m === 'smug' ? -7 : 0
  )
}
export function judgmentSymbol(id) {
  let s = ''
  if (id === 'sieste') s = at(moshiHead('sleep', false), 122, 157, 0.375, -7) + sleeping(153, 81, 0.5)
  if (id === 'neko-punch')
    s = burst(133, 138, 130, 113, 11, G, 5) + at(bigPaw(), 125, 132, 0.98, -22) + ln('M85 56L67 16M50 87L18 60', 8)
  if (id === 'vexe') s = at(moshiHead('angry', false), 125, 139, 0.41, -6) + vein(178, 58, 1.16)
  if (id === 'faim') s = sushi(125, 132, 1.92, -18) + spark(87, 58, 29, H, 5)
  if (id === 'oreilles') s = at(moshiHead('oreilles', false), 125, 139, 0.395) + twin(spark(47, 32, 20, H, 5), 128)
  if (id === 'patte') s = at(bigPaw(), 128, 136, 1.28, 12)
  return (
    c(128, 133, 109, I) +
    c(128, 126, 109, S, 8) +
    c(128, 126, 98, id === 'sieste' ? B : id === 'faim' ? M : id === 'oreilles' ? P : R) +
    s
  )
}
export function rollM(i) {
  let a = i * 60
  return at(rot(throne('hero'), a, 500, 500), 49, 49, 0.409)
}
export function judgmentPose(id) {
  let d = throne(id)
  if (id === 'oreilles') {
    d = at(d, 17, 28, 0.966)
    d =
      clip(
        c(500, 500, 472, I),
        c(500, 500, 476, '#7D37B6') +
          series(8, (i) => c(500, 500, 466 - i * 58, i % 2 ? P : C)) +
          rays(500, 500, 750, 750, 28, G, 39, 0, 0.03, 2.8)
      ) + d
  }
  return d
}
export async function makeMoshi() {
  const root = 'moshi/2d/'
  const large = (name, size, s) =>
    save(root + 'moshi_' + name, size, size, s, { vb: [0, 0, 1000, 1000], source: 'moshi/' + name })
  if ([0, 1].includes(phase)) {
    for (let [name, size] of [
      ['hero', 2048],
      ['announce', 1200],
      ['stamp', 1200],
      ['sleep', 1200]
    ])
      await large(name, size, throne(name))
    await save(root + 'moshi_hajime', 1600, 900, hajime(), { source: 'moshi/hajime' })
    await save(root + 'moshi_chibi', 512, 512, faceM(), { source: 'moshi/chibi' })
    for (const expr of portraitsM)
      await save(root + 'moshi_portraits_' + expr, 256, 256, faceM(expr), { vb: [0, 0, 512, 512] })
    await sequence(root + 'moshi_roll', 'roll', 6, 512, 512, rollM, 12, true, { cols: 3 })
    await sequence(root + 'moshi_idle_ui', 'idle', 6, 512, 512, (i) => at(throne('idle', i), 0, 0, 0.512), 6, true, {
      cols: 3
    })
    await save('ui/screens/desktop/moshi_closed', 1200, 1200, throne('closed'), {
      vb: [0, 0, 1000, 1000],
      source: 'moshi/closed'
    })
  }
  if ([0, 4].includes(phase)) {
    await save(root + 'moshi_paw', 1024, 1024, at(bigPaw(), 512, 540, 5.25, 8), { source: 'moshi/paw' })
    await save('ui/screens/judgment/sushi-bonus', 128, 128, sushi(64, 65, 1.02, -15))
  }
  for (let { id, jp } of forPhase(judgments)) {
    await large('judgment_' + id, 1200, judgmentPose(id))
    await save('ui/screens/judgment/icon_' + id, 256, 256, judgmentSymbol(id))
    await save(
      'ui/screens/judgment/title_' + id,
      800,
      240,
      sticker(jp, 400, 115, 192, I, JP, 733, 9, H, WHITE, -6),
      { source: 'judgments/' + id }
    )
  }
}
