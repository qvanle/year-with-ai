// Lời cố định của trang bằng tiếng Việt: cùng tên, cùng khóa và cùng hàm với words.js. Mỗi tên chỉ viết ở một chỗ.
export const TABS = [
  { id: 'recap', name: 'Nhìn lại', day: 'Một năm. Đủ mọi khúc quanh của con đường.', night: 'Ngồi bên bếp lửa. Năm vừa rồi đã đi thế này.', holds: 'Cả năm gói trong vài hình.' },
  { id: 'journey', name: 'Hành trình', day: 'Đường đã mở. Xem người lữ hành đi được bao xa.', night: 'Đếm những chiếc đèn lồng. Mỗi chiếc là một ngày trên đường.', holds: 'Bạn làm ngày nào, giờ nào, và đổi cách làm ra sao.' },
  { id: 'achievements', name: 'Mang về', day: 'Mở tay nải ra. Đây là những thứ người lữ hành mang về.', night: 'Dưới ánh đèn, người lữ hành bày ra của cải trong một năm.', holds: 'Những gì đã làm ra, và cách làm thay đổi thế nào.' },
  { id: 'glimmers', name: 'Đốm sáng', day: 'Có những khoảnh khắc ánh lên trong nắng.', night: 'Đứng yên nhé. Đom đóm đang bay ra.', holds: 'Những lần làm hay, kể lại từng chuyện.' },
  { id: 'stumbles', name: 'Vấp ngã', day: 'Không phải bước nào cũng vững.', night: 'Coi chừng rễ cây. Người lữ hành từng ngã ở đây.', holds: 'Những lần vướng, mất gì, và làm sao nhận ra sớm.' },
  { id: 'wisdom', name: 'Đúc kết', day: 'Những điều con đường dạy.', night: 'Những điều khu rừng thì thầm.', holds: 'Ba bài học, mỗi bài có cách sửa từng bước.' },
  { id: 'character', name: 'Chân dung', day: 'Ai đã đi con đường này?', night: 'Nhìn xuống mặt nước. Ai đang nhìn lại?', holds: 'Kiểu người nào khi làm với AI, mạnh và yếu ở đâu.' },
]

// Chưa đủ 11 tháng thì không gọi là một năm.
export const short = months => months < 11
export const title = months => short(months) ? 'Một chặng đường' : 'Một năm'
export function opening(id, world, months = 12) {
  const line = TABS.find(t => t.id === id)[world]
  return short(months) ? line.replace('Một năm', 'Một chặng đường').replace('Năm vừa rồi', 'Chặng vừa rồi').replace('trong một năm', 'trên chặng đường') : line
}

export const FAMILIES = {
  skywatchers: { name: 'Hội Ngắm Trời', about: 'tính đường trước và hay hỏi vì sao' },
  roadmakers: { name: 'Hội Đắp Đường', about: 'tính đường trước, rồi làm cho đến cùng' },
  wanderers: { name: 'Hội Rong Chơi', about: 'bắt tay làm ngay và hay hỏi vì sao' },
  riders: { name: 'Hội Phi Ngựa', about: 'bắt tay làm ngay, rồi làm cho đến cùng' },
}

const type = (family, name, line, gift, shadow) => ({ family, name, line, gift, shadow })
export const TYPES = {
  MCWR: type('skywatchers', 'Người Giữ Chuyện Xưa', 'Thuộc đường đi, thuộc cả chuyện của từng viên đá.', 'Hiểu một điều đến tận gốc', 'Còn mải đọc khi đã đến giờ đi'),
  MCWB: type('skywatchers', 'Người Vẽ Núi Sông', 'Đi đâu vẽ đó, và hỏi đất vì sao mang hình ấy.', 'Nối được những nơi xa nhau', 'Bản đồ chồng cao, đường vẫn đợi'),
  MFWR: type('skywatchers', 'Người Đọc Sao', 'Chỉnh hướng, để thuyền tự trôi, rồi ngửa mặt đọc trời.', 'Bình tĩnh và nhìn xa', 'Muộn mới hay thuyền đã đổi hướng'),
  MFWB: type('skywatchers', 'Người Thắp Hải Đăng', 'Dẫn nhiều con thuyền bằng một bầu trời.', 'Thấy được điều người khác bỏ sót', 'Đứng xa mọi mạn thuyền'),
  MCHR: type('roadmakers', 'Người Vững Bước', 'Vạch đường rồi đi từng bước cho đến cuối.', 'Đến đúng nơi đã định', 'Tin bản đồ hơn tin mặt đất'),
  MCHB: type('roadmakers', 'Người Giữ Chìa Khóa', 'Trại nào cũng đủ đồ, sổ nào cũng ngay ngắn.', 'Lo nhiều việc mà không rơi việc nào', 'Trại nào cũng đợi một người'),
  MFHR: type('roadmakers', 'Người Bắc Cầu', 'Tính một lần cho kỹ, rồi để việc tự sang bờ.', 'Ít lời mà được việc lớn', 'Đến cuối mới thấy vết nứt'),
  MFHB: type('roadmakers', 'Người Gọi Đoàn Xe', 'Cho nhiều xe lăn bánh, mỗi xe một bản đồ.', 'Cùng lúc đến được nhiều nơi', 'Có xe còn đợi ngoài cổng'),
  PCWR: type('wanderers', 'Người Gõ Cửa Đá', 'Cứ đi đã, đến khúc quanh nào cũng hỏi.', 'Vừa đi vừa học', 'Đường cứ dài thêm ra'),
  PCWB: type('wanderers', 'Người Hái Lá', 'Đi qua cánh đồng nào cũng nhặt được thứ hay.', 'Mang về những ý bất ngờ', 'Giỏ đầy, cơm chín chẳng mấy bữa'),
  PFWR: type('wanderers', 'Người Lặn Hồ Sâu', 'Nhảy xuống một hồ, để nước chỉ lối.', 'Tìm ra thứ chẳng ai đi tìm', 'Ở dưới sâu quên cả giờ giấc'),
  PFWB: type('wanderers', 'Người Đuổi Mây', 'Thấy đám mây lạ là theo, mặc mây trôi.', 'Đón nhận mọi thứ', 'Ít nơi thành được nhà'),
  PCHR: type('riders', 'Người Mở Đường', 'Vừa đi vừa phát lối, tay không rời rìu.', 'Nhanh, và thấy chỗ hỏng trước tiên', 'Có lối phải phát hai lần'),
  PCHB: type('riders', 'Người Nhóm Lửa', 'Trại nào cũng nhóm bếp, và giữ cho bếp nào cũng cháy.', 'Việc gì cũng khơi lên được', 'Quá nhiều bếp cho một người'),
  PFHR: type('riders', 'Người Thả Buồm', 'Giương buồm lên, việc còn lại để gió lo.', 'Ít sức mà đi xa', 'Gió có khi chọn luôn bến đỗ'),
  PFHB: type('riders', 'Người Cưỡi Bão', 'Cưỡi nhiều cơn gió, xem cơn nào đưa đi được.', 'Nhanh khó ai theo kịp', 'Vài lần đáp xuống khá đau'),
}

// Bạn đồng hành mở đầu, dẫn dắt và nhìn khác đi, còn nhịp đi thì giống.
const OTHER = { M: 'P', P: 'M', C: 'F', F: 'C', W: 'H', H: 'W' }
export const companion = code => [...code.slice(0, 3)].map(l => OTHER[l]).join('') + code[3]

export const SIDES = {
  begin: { question: 'Bạn bắt đầu một việc thế nào?', measure: 'Số tin nhắn bàn cách làm trước khi làm', line: 'Từ 8 trong 100 tin nhắn trở lên là “Tính trước rồi làm”', ask: 'Trước khi làm, bạn tính đường trước hay bắt tay làm ngay?',
    ways: { M: { name: 'Bản đồ', end: 'Tính trước rồi làm', means: 'Tính đường trước khi làm' }, P: { name: 'Bước chân', end: 'Làm ngay', means: 'Bắt tay làm ngay' } } },
  lead: { question: 'Bạn giao việc cho AI thế nào?', measure: 'Số bước AI tự làm sau mỗi tin nhắn', line: 'AI tự làm từ 8 bước trở lên là “Giao AI làm một mạch”', ask: 'Bạn chỉ cho AI từng bước, hay để nó làm một mạch?',
    ways: { C: { name: 'Kề bên', end: 'Làm từng bước cùng AI', means: 'Đi cùng AI từng bước' }, F: { name: 'Buông tay', end: 'Giao AI làm một mạch', means: 'Giao cho AI làm một mạch' } } },
  look: { question: 'Bạn muốn gì khi làm với AI?', measure: 'Số tin nhắn hỏi cho hiểu', line: 'Từ 20 trong 100 tin nhắn trở lên là “Hỏi cho hiểu”', ask: 'Bạn hay hỏi vì sao và làm thế nào, hay cần kết quả là đủ?',
    ways: { W: { name: 'Tò mò', end: 'Hỏi cho hiểu', means: 'Hỏi vì sao trong lúc làm' }, H: { name: 'Hái quả', end: 'Cần ra kết quả', means: 'Làm sao cho ra kết quả' } } },
  move: { question: 'Một ngày bạn làm mấy việc?', measure: 'Số dự án làm mỗi ngày', line: 'Không quá 2 dự án một ngày là “Một việc một lúc”', ask: 'Ngày thường, bạn làm một dự án hay nhiều?',
    ways: { R: { name: 'Dòng sông', end: 'Một việc một lúc', means: 'Mỗi lúc một dự án' }, B: { name: 'Làn gió', end: 'Nhiều việc cùng lúc', means: 'Nhiều dự án cùng lúc' } } },
}

export const SKY = {
  sun: { name: 'Mặt trời', under: 'dưới nắng', means: 'Làm việc nhiều nhất vào ban ngày.' },
  moon: { name: 'Mặt trăng', under: 'dưới trăng', means: 'Làm việc nhiều vào buổi tối và ban đêm.' },
}
export const typeName = (code, sky) => `${TYPES[code].name}, ${SKY[sky].under}`

export const FIRST_STEPS = { name: 'Bước Chân Đầu', line: 'Vừa mới rời làng.', why: 'Đi đủ 14 ngày sẽ biết kiểu người.' }

const vi = v => v.toLocaleString('vi-VN')
const habit = (name, short, question, said, advice) => ({ name, short, question, advice, said: (v, first) => `${said(vi(v))}${first == null ? '' : ` Đầu năm là ${vi(first)}.`}` })
export const HABITS = {
  clear: habit('Nói rõ mình muốn gì', 'Nói rõ yêu cầu', 'Tin nhắn có nói kết quả, giới hạn hay lý do không?',
    v => `${v} trong 100 tin nhắn nói rõ kết quả, giới hạn hoặc lý do.`, 'Trong yêu cầu tiếp theo, hãy viết một câu tả kết quả bạn muốn thấy.'),
  proof: habit('Bảo AI chạy thử', 'Bảo chạy thử', 'Bạn có bảo AI chạy thử hay kiểm tra không?',
    v => `${v} trong 100 tin nhắn bảo AI chạy thử hoặc kiểm tra.`, 'Khi AI báo xong, hãy bảo nó chạy thử và cho bạn xem kết quả.'),
  understand: habit('Hỏi vì sao', 'Hỏi vì sao', 'Bạn có hỏi vì sao, làm thế nào không?',
    v => `${v} trong 100 tin nhắn hỏi vì sao hoặc làm thế nào.`, 'Khi AI làm xong một việc, hãy hỏi nó vì sao chọn cách đó.'),
  plan: habit('Lên kế hoạch trước khi làm', 'Lên kế hoạch', 'Bạn có bàn cách làm trước khi làm không?',
    v => `${v} trong 100 tin nhắn bàn cách làm trước khi làm.`, 'Trước một việc lớn, hãy bảo AI viết kế hoạch ngắn và đọc nó trước.'),
  wrong: habit('Nói ngay khi AI làm sai', 'Chỉ chỗ AI sai', 'Thấy AI làm sai, bạn có nói ra không?',
    v => `${v} trong 100 tin nhắn báo cho AI biết nó làm sai.`, 'Thấy AI làm sai, hãy nói rõ sai ở đâu rồi mới cho làm tiếp.'),
  control: habit('Dừng và sửa AI kịp lúc', 'Dừng AI kịp lúc', 'Khi AI đang làm, bạn có dừng hay chỉnh nó không?',
    v => `Cứ 100 tin nhắn thì có ${v} lần người lữ hành dừng hoặc sửa AI.`, 'Trong lúc AI làm, hãy đọc từng bước và dừng nó ngay khi đi lệch.'),
  focus: habit('Làm ít dự án một lúc', 'Ít việc một lúc', 'Một ngày bạn làm mấy dự án?',
    v => `Mỗi ngày người lữ hành làm ${v} dự án.`, 'Hãy làm xong hoặc ghi lại việc đang dở, rồi mới mở việc mới.'),
}
export const LEVELS = ['Cần tập', 'Tạm được', 'Tốt', 'Rất tốt']
export const CHANGE = { better: 'tốt hơn', same: 'như cũ', worse: 'kém đi' }
export const MATE_ROWS = { begin: 'Khi bắt đầu việc', lead: 'Khi giao việc cho AI', look: 'Điều họ muốn' }
export const LEARN = { M: 'Gặp một việc nhỏ, hãy cho AI làm ngay một bản thử, xem rồi mới chỉnh.', P: 'Trước một việc lớn, hãy bảo AI viết kế hoạch ngắn rồi mới cho làm.' }
export const LINKS = { good: 'Xem thêm ở Đốm sáng', gap: 'Xem ở Vấp ngã', next: 'Xem cách làm', fix: 'Xem cách sửa' }

export const CAPTIONS = {
  clock: 'Tin nhắn gửi vào giờ nào trong ngày.',
}

export const SENTENCES = {
  notMeasured: 'Chỗ này chưa đo được.',
  momentsFromArchive: 'Các khoảnh khắc này lấy từ tin nhắn, chưa đọc đầy đủ từng cuộc trò chuyện.',
  oldMoment: 'Đây là bản ghi ngắn kiểu cũ. Hãy nhờ AI viết lại để thấy rõ chuyện đã xảy ra.',
  habitNotMeasured: 'Chưa đo được thói quen này.',
  endsAdvice: 'Trước khi đóng một cuộc trò chuyện, hãy hỏi AI còn gì chưa xong.',
  questionsIntro: 'Không ai chấm điểm. Trả lời thật với mình là đủ.',
  warning: 'Làm ngay hôm nay',
  youAre: 'Người lữ hành trong trang này là bạn.',
  theyAre: 'Người lữ hành là người đã gửi trang này.',
}

// Mỗi hình có hai dòng: `say` kể về người lữ hành này, `read` chỉ cách xem.
const n0 = v => v.toLocaleString('vi-VN')
// Tên đứng giữa câu: chữ hoa đầu một từ thường thì hạ xuống.
const inside = t => /^.\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t
const most = l => l.trim().split(/\s+/).length <= 20
const habitsSay = n => !n.lit && !n.weak ? 'Chưa chấm được thói quen nào.' : [n.start !== false && n.grew != null ? `${n.grew} trên ${n.lit} thói quen tốt hơn đầu năm.` : '', n.weak ? `Nên tập thêm: ${inside(n.weak)}.` : ''].filter(Boolean).join(' ')
const THINGS = { changes: 'lần lưu bản mới', chats: 'cuộc trò chuyện', messages: 'tin nhắn' }
const verdict = () => ({ say: n => n.text, read: () => '' })
export const CHARTS = {
  sun: { say: n => n.shared ? (n.short ? 'Hình cho thấy lúc nào người lữ hành làm nhiều, lúc nào ít.' : `${n.quiet} là tháng người lữ hành làm việc với AI ít nhất.`) : n.short ? `Đến nay, trong ${n0(n.total)} ngày, người lữ hành làm việc với AI ${n0(n.on)} ngày.` : `Trong ${n0(n.total)} ngày, người lữ hành làm việc với AI ${n0(n.on)} ngày. ${n.quiet} làm ít nhất.`,
    read: () => 'Mỗi tia là một ngày. Tia dài là ngày làm nhiều.' },
  good: verdict(), gap: verdict(), next: verdict(),
  hours: { say: n => n.shared ? `Người lữ hành nhắn cho AI nhiều nhất lúc ${n.peak}:00.` : `${n.short ? 'Đến nay, người' : 'Người'} lữ hành nhắn cho AI nhiều nhất lúc ${n.peak}:00. Cứ 100 tin thì ${n.night} tin gửi sau nửa đêm.`,
    read: () => 'Mỗi nan là một giờ. Nan càng dài, giờ đó càng nhiều tin nhắn.' },
  week: { say: n => n.short ? `Đến nay, người lữ hành làm nhiều việc nhất vào ${n.best}.` : `Người lữ hành làm nhiều việc nhất vào ${n.best}, ít nhất vào ${n.low}.`,
    read: () => 'Cột càng cao, ngày đó trong tuần càng nhiều việc.' },
  months: { say: n => n.shared ? `${n.best} là tháng người lữ hành làm được nhiều nhất.` : `${n.short ? 'Đến nay, tháng' : 'Tháng'} nhiều việc nhất là ${n.best.toLowerCase()}, với ${TEXT.count(n.what, n.value)}.`,
    read: n => `Mỗi cột là một tháng. Cột càng cao, tháng đó càng nhiều ${THINGS[n.what]}.` },
  endings: { say: n => `Trong ${n0(n.chats)} cuộc được đọc kỹ${n.all > n.chats ? ` (cả năm có ${n0(n.all)})` : ''}, ${n0(n.done)} cuộc xong hẳn. ${n0(n.waiting)} cuộc dừng lại khi AI còn đợi bạn trả lời.`,
    read: () => 'Mỗi chấm là một cuộc. Hình của chấm cho biết cuộc đó kết thúc ra sao.' },
  habits: { say: habitsSay,
    read: n => n.start ? 'Điểm càng xa tâm càng tốt. Nét đứt là lúc đầu.' : 'Điểm càng xa tâm, thói quen càng tốt.' },
  calendar: { say: n => !n.date ? 'Hình cho thấy ngày nào người lữ hành làm, ngày nào nghỉ.' : `${n.short ? 'Đến nay, ngày' : 'Ngày'} người lữ hành làm nhiều việc nhất là ${n.date}.`,
    read: () => 'Mỗi ô là một ngày. Ô càng to và đậm, ngày đó càng nhiều việc.' },
  weekhours: { say: n => n.day ? `${n.short ? 'Đến nay, người' : 'Người'} lữ hành nhắn cho AI nhiều nhất lúc ${n.hour}:00 ${n.day}.` : 'Hình cho thấy trong tuần, giờ nào người lữ hành hay nhắn cho AI.',
    read: () => 'Mỗi chấm là một giờ trong tuần. Chấm càng to, càng nhiều tin nhắn.' },
  walks: { say: n => n.shared ? 'Có những đợt dài làm liền, và cả những đợt nghỉ dài.' : `${n.short ? 'Đến nay, đợt' : 'Đợt'} làm liền dài nhất là ${n0(n.walk)} ngày. Đợt nghỉ dài nhất là ${n0(n.rest)} ngày.`,
    read: () => 'Chấm đặc là ngày có làm, chấm rỗng là ngày nghỉ.' },
  turns: { say: n => `${n.short ? `Đến nay, có ${n0(n.count)} lần cách làm việc đổi rõ` : `Có ${n0(n.count)} lần cách làm việc đổi rõ trong năm`}, lần đầu vào ${n.month.toLowerCase()}.`,
    read: () => 'Đường kẻ là số tin nhắn mỗi tuần. Số trên cờ khớp với danh sách bên dưới.' },
  made: { say: n => !n.code ? `Người lữ hành đã mở ${n0(n.chats)} cuộc trò chuyện với AI trong ${n0(n.months)} tháng.` : n.shared ? 'Hình cho thấy mỗi tháng người lữ hành làm được bao nhiêu.' : `Người lữ hành đã thêm ${n0(n.features)} tính năng, qua ${n0(n.commits)} lần lưu bản mới.`,
    read: n => n.code ? 'Phần mềm được viết bằng các dòng lệnh. Nhiều chưa chắc đã hay. Bấm một tháng.' : 'Cột càng cao, tháng đó càng nhiều. Chạm vào tháng để xem chuyện.' },
  ends: { say: n => n.read ? `Trong ${n0(n.read)} cuộc được đọc kỹ${n.all > n.read ? ` (cả năm có ${n0(n.all)})` : ''}, ${n0(n.ok)} cuộc xong hoặc gần xong.` : `Trong 100 cuộc trò chuyện với AI, ${n.pct} cuộc làm xong hoặc gần xong.`,
    read: () => 'Cả thanh là mọi cuộc. Đoạn càng dài, loại đó càng nhiều cuộc.' },
  craft: { say: n => n.to == null ? 'Hình cho thấy cách làm phần mềm đã khác đi qua từng quý.' : `Trong 100 lần lưu bản mới, số có kèm phần tự dò lỗi ${n.to < n.from ? 'giảm' : 'tăng'} từ ${n.from} ${n.to < n.from ? 'xuống' : 'lên'} ${n.to}.`,
    read: () => 'Mỗi đường đi từ ba tháng đầu đến ba tháng cuối.' },
  kind: { say: n => n.family ? `${n.name || 'Đây'} là một trong 16 kiểu. Kiểu này ${n.about}.` : n.first ? 'Làm đủ 14 ngày thì sẽ biết kiểu người.' : 'Chưa biết kiểu người, vì còn vài câu hỏi chưa trả lời.',
    read: () => '' },
  sides: { say: n => n.close ? `Trong 4 cách làm việc, ${4 - n.close} cách đã rõ. Riêng “${end(n.name)}” thì gần như ở giữa.` : 'Cả 4 cách làm việc của người lữ hành đều rõ ràng.',
    read: () => 'Chấm càng xa vạch giữa, người lữ hành càng nghiêng về phía đó.' },
  habitlines: { say: habitsSay,
    read: n => n.start ? 'Vòng tròn là lúc đầu, chấm đặc là bây giờ. Càng sang phải càng tốt.' : 'Càng sang phải, thói quen càng tốt.' },
  mate: { say: n => n.say, read: () => '' },
  strengths: { say: () => '', read: () => '' },
  shadows: { say: () => '', read: () => '' },
  lights: { say: n => `Có ${n0(n.count)} khoảnh khắc người lữ hành làm tốt. Khoảnh khắc đáng kể nhất đứng đầu.`,
    read: () => '' },
  stones: { say: n => `Có ${n0(n.count)} lần vấp đáng nhớ. Lần đáng sửa nhất đứng đầu.`,
    read: () => '' },
  lessons: { say: n => `Có ${n0(n.count)} bài học. Mỗi bài chỉ cách sửa một chỗ hay vấp.`,
    read: () => '' },
  goals: { say: n => `Có ${n0(n.count)} con số nên đạt, tính từ mức của hôm nay.`,
    read: () => 'Chấm tròn là hôm nay, lá cờ là mức muốn đạt.' },
  type: { say: n => n.ways ? `${n.name} là một trong 16 kiểu: ${inside(meaning(n.ways[0]))} và ${inside(meaning(n.ways[3]))}.` : n.first ? 'Làm đủ 14 ngày thì sẽ biết kiểu người.' : 'Chưa biết kiểu người, vì còn vài câu hỏi chưa trả lời.',
    read: n => n.ways ? 'Không kiểu nào hơn kiểu nào.' : 'Kiểu người cho biết cách bạn làm việc với AI.' },
}
const meaning = name => Object.values(SIDES).flatMap(s => Object.values(s.ways)).find(w => w.name === name)?.means || name
const end = name => Object.values(SIDES).flatMap(s => Object.values(s.ways)).find(w => w.name === name)?.end || name
export const fits = (mate, name) => `Kiểu này mạnh ở chỗ ${name} còn yếu. Làm chung hoặc học theo họ đều có ích.`

export const ENDS = {
  recap: () => '', journey: () => '', achievements: () => '', glimmers: () => '', stumbles: () => '', wisdom: () => '',
  character: n => n.guess ? 'Đây mới là đoán, vì chưa đủ 200 tin nhắn. Trang này không phải trắc nghiệm tính cách.' : n.unlit ? 'Đây không phải trắc nghiệm tính cách. Bản đọc đầy đủ sẽ thắp sáng các thói quen còn lại.'
    : 'Đây không phải trắc nghiệm tính cách. Các mốc cần tập, tạm được, tốt là do chúng tôi tự chọn.',
}
export const OUTCOMES = { done: 'Xong', mostly: 'Gần xong', notDone: 'Chưa xong', talk: 'Chỉ trò chuyện', waiting: 'Đợi trả lời' }

export const EMPTY = {
  story: 'Câu chuyện chưa được viết. Hãy nhờ AI của bạn viết.',
  code: 'Chưa thấy phần mềm nào được lưu. Hãy đếm lại trong thư mục mã nguồn có git.',
  craft: 'Chưa đủ để so sánh. Lưu thêm nhiều bản mới nữa là có.',
  quests: 'Chưa đọc cuộc trò chuyện nào. Bản đọc đầy đủ sẽ có phần này.',
  habits: 'Các thói quen chưa sáng. Hãy nhờ AI đọc đầy đủ để thắp lên.',
  type: 'Chưa có kiểu người. Trả lời nốt các câu hỏi còn thiếu là biết.',
  turns: 'Chưa có bước ngoặt. Đi đường dài hơn sẽ thấy.',
  months: 'Chưa có tháng nào để xem. Khi lịch sử dài hơn sẽ có.',
  glimmers: 'Chưa có đốm sáng. Viết xong câu chuyện là thấy.',
  stumbles: 'Không tìm thấy vấp ngã nào trong lịch sử này.',
  kept: 'Người lữ hành giữ riêng những lần vấp ngã.',
  lessons: 'Chưa có bài học. Viết xong câu chuyện là thấy.',
  goals: 'Chưa có đích đến. Hãy cùng AI của bạn đặt vài đích.',
}

export const CONCLUSION = { good: 'Làm tốt nhất', gap: 'Hay vướng nhất', next: 'Nên làm gì tiếp' }

// Kết luận trang tự viết khi câu chuyện chưa có `findings`. `strong`: hai thói quen {id} mạnh nhất; `grew`: {id, from, to} hoặc null; `weak`: {id, value}.
const habitName = h => inside(HABITS[h.id].name)
export const FINDINGS = {
  habits: ({ strong, grew, weak }) => ({
    title: `Mạnh ở việc ${strong.map(habitName).join(' và ')}`,
    text: [`Người lữ hành làm tốt nhất ở hai việc: ${strong.map(habitName).join(' và ')}.`,
      grew ? `Tiến bộ nhiều nhất là việc ${habitName(grew)}. ${HABITS[grew.id].said(grew.to, grew.from)}` : '',
      `Việc cần tập thêm là ${habitName(weak)}.`].filter(Boolean).join(' '),
    advice: HABITS[weak.id].advice,
  }),
  journey: n => ({
    title: `Làm việc với AI ${n0(n.on)} trong ${n0(n.total)} ngày`,
    text: n.walk ? `Đợt làm liền dài nhất là ${n0(n.walk)} ngày. Đợt nghỉ dài nhất là ${n0(n.rest)} ngày.` : 'Có những đợt làm dài, và cả những đợt nghỉ.',
    advice: 'Sau một đợt làm dài, hãy chừa sẵn một ngày để nghỉ.',
  }),
  achievements: n => n.code ? {
    advice: 'Khi nhờ AI thêm tính năng, hãy bảo nó viết kèm phần tự dò lỗi.',
    title: `Thêm được ${n0(n.features)} tính năng`,
    text: `Người lữ hành đã lưu bản mới ${n0(n.commits)} lần.${n.from == null ? '' : ` Trong 100 lần lưu, số có kèm phần tự dò lỗi đầu năm là ${n.from}, bây giờ là ${n.to}.`}`,
  } : {
    advice: 'Trước khi đóng một cuộc trò chuyện, hãy ghi lại nó đã làm được gì.',
    title: `Đã mở ${n0(n.chats)} cuộc trò chuyện với AI`,
    text: `Các cuộc trò chuyện trải ra trong ${n0(n.months)} tháng.`,
  },
}

// Kết luận dưới mỗi hình khi câu chuyện chưa viết: hình ấy nói gì về cách làm. Không lặp lại con số trên hình.
const few = 'Chưa đủ ngày để kết luận.'
const known = (...v) => v.every(x => x != null && !Number.isNaN(x))
export const READS = {
  sun: ({ on, total }) => !known(on, total) || total < 14 ? few : on >= total * .7 ? 'Với người lữ hành, làm cùng AI đã thành việc gần như ngày nào cũng làm.'
    : on >= total * .4 ? 'Người lữ hành dùng AI khá thường xuyên, xen giữa là những ngày làm việc khác hoặc nghỉ.' : 'Người lữ hành chỉ tìm đến AI khi có việc cần, chưa thành nếp hằng ngày.',
  hours: ({ peak, night }) => !known(peak) ? few : night > 15 ? 'Nhiều tin được gửi lúc khuya. Việc dễ làm hỏng thì để sáng mai hãy làm.'
    : peak >= 18 ? 'Buổi tối là lúc người lữ hành làm nhiều nhất. Việc khó nên làm vào giờ đó.' : 'Người lữ hành làm chủ yếu vào ban ngày. Việc khó nên làm vào lúc bạn hay làm nhất.',
  week: ({ bestValue, lowValue }) => !known(bestValue, lowValue) || !bestValue ? few : bestValue >= 2 * lowValue ? 'Tuần của người lữ hành có ngày dồn, ngày thưa. Việc lớn nên bắt đầu vào ngày dồn.'
    : 'Người lữ hành giữ nhịp khá đều giữa các ngày, nên việc ít khi bị nguội.',
  months: ({ value, total, months }) => !known(value, total, months) || months < 2 ? few : value >= 2 * total / months ? 'Người lữ hành làm theo đợt: có lúc dồn sức hẳn, rồi chậm lại.'
    : 'Người lữ hành làm đều qua các tháng, ít khi dồn hết vào một lúc.',
  endings: ({ waiting, chats }) => !known(waiting, chats) || !chats ? few : waiting > chats / 10 ? 'Người lữ hành mở việc nhanh hơn khép việc, nên còn nhiều chỗ bỏ lửng.'
    : waiting ? 'Phần lớn việc đã mở đều được khép lại, chỉ còn ít chỗ chờ.' : 'Người lữ hành đã mở việc nào thì khép việc đó.',
  calendar: ({ on, total }) => !known(on, total) || total < 14 ? few : on >= total * .7 ? 'Ngày nghỉ thưa thớt. Nghỉ có chủ ý sẽ giúp đầu óc trở lại với việc cũ rõ hơn.'
    : on >= total * .4 ? 'Người lữ hành làm từng đợt và có khoảng nghỉ xen giữa.' : 'Những ngày làm còn rải rác, nên mỗi lần quay lại phải nhớ lại việc.',
  weekhours: ({ weekend }) => !known(weekend) ? few : weekend < 15 ? 'Người lữ hành để cuối tuần gần như trống việc với AI.'
    : weekend > 35 ? 'Cuối tuần cũng là lúc làm việc chính của người lữ hành.' : 'Việc chính nằm ở ngày thường, cuối tuần chỉ làm thêm một ít.',
  walks: ({ walk, rest }) => !known(walk, rest) ? few : walk >= 30 ? 'Người lữ hành theo việc rất bền, có thể đi một mạch dài. Nên chủ động chen ngày nghỉ vào.'
    : rest >= 7 ? 'Người lữ hành làm theo đợt, và dám nghỉ hẳn giữa hai đợt.' : 'Người lữ hành làm và nghỉ xen nhau trong những quãng ngắn.',
  turns: ({ count }) => !known(count) ? few : count >= 4 ? 'Người lữ hành hay thử cách mới, và chịu đổi khi cách cũ không còn hợp.'
    : count >= 1 ? 'Người lữ hành giữ cách làm quen, chỉ đổi khi có lý do rõ.' : 'Cách làm gần như không đổi. Thử đổi một thói quen nhỏ xem sao.',
  made: ({ code, features, commits, chats, months }) => !code ? known(chats, months) && months ? 'Người lữ hành dùng AI để hỏi và bàn việc nhiều hơn là để làm phần mềm.' : few
    : !known(features, commits) || !features ? few : commits >= 3 * features ? 'Người lữ hành làm từng bước nhỏ và lưu nhiều lần, nên dễ tìm ra chỗ sai.' : 'Người lữ hành làm mỗi lần một phần lớn. Chia nhỏ ra thì hỏng cũng dễ sửa.',
  ends: ({ pct }) => !known(pct) ? few : pct >= 80 ? 'Đã bắt tay vào việc gì, người lữ hành thường theo đến khi ra kết quả.'
    : pct >= 50 ? 'Hơn nửa số việc đi được đến cuối. Giao việc nhỏ và rõ hơn sẽ khép được nhiều hơn.' : 'Nhiều việc dừng giữa đường. Mỗi lần chỉ nên mở một việc.',
  craft: ({ from, to }) => !known(from, to) ? few : to - from >= 10 ? 'Người lữ hành ngày càng bắt AI chứng tỏ là phần mềm chạy được.'
    : from - to >= 10 ? 'Gần đây làm nhanh hơn kiểm. Nên bảo AI viết lại phần tự dò lỗi.' : 'Cách kiểm tra phần mềm gần như không đổi.',
  sides: ({ close }) => !known(close) ? few : close ? 'Người lữ hành có cách làm riêng, nhưng vẫn đổi qua lại được khi việc cần.' : 'Người lữ hành có một lối làm rất rõ. Gặp việc lạ, thử lối ngược lại một lần.',
  habitlines: ({ grew, lit }) => !known(grew, lit) || !lit ? few : grew > lit / 2 ? 'Người lữ hành học được từ chính việc mình làm, phần lớn thói quen đang đi lên.'
    : grew ? 'Vài thói quen đã tiến, phần còn lại vẫn như cũ. Nên tập mỗi lần một cái.' : 'Các thói quen chưa đổi nhiều. Chọn một cái và tập trong một tháng.',
}

// Số, ngày và mọi câu mà trang tự ghép.
export const LOCALE = 'vi-VN'
export const num = n => n.toLocaleString(LOCALE)
export const compact = n => n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n)
const eachMonth = month => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(LOCALE, { month, timeZone: 'UTC' }).format(Date.UTC(2026, i, 1)))
export const MONTHS = eachMonth('long').map(m => m[0].toUpperCase() + m.slice(1))
export const MONTHS_SHORT = MONTHS.map((_, i) => `Th${i + 1}`)
export const MONTHS_LETTER = MONTHS.map((_, i) => String(i + 1))
export const WEEK = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const WEEK_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const WEEK_LETTER = WEEK_SHORT
export const OF100 = /\btr(?:ong|ên) 100(?!\d)/                      // đơn vị hay đích của câu chuyện nói đây là phần trăm

const count = (kind, n) => `${num(n)} ${LABELS[kind]}`
const counts = (m, c) => [m && count('messages', m), c && count('changes', c)].filter(Boolean).join(', ') || LABELS.rest
const both = (m, c) => c == null ? count('messages', m) : `${count('messages', m)}, ${count('changes', c)}`
export const TEXT = {
  count,
  pictured: (v, kind) => `${compact(v).replace('k', ' nghìn')} ${NOUNS[kind]}`,
  nightShare: pct => `${num(pct)}% tin gửi sau nửa đêm`,
  sunTurns: n => n > 1 ? `Số 1 đến ${num(n)} là những lần đổi cách làm.` : 'Số 1 là lần đổi cách làm.',
  sunRing: 'Quầng vàng cho thấy đợt nào làm nhiều, đợt nào làm ít.',
  tip: (name, what) => `${name}: ${what}`,
  sentence: (name, what) => `${name}: ${what}.`,
  lead: name => `${name}: `,
  list: (name, pairs) => `${name}: ${pairs.map(([a, b]) => `${a} ${b}`).join(', ')}.`,
  all: (name, sentences) => `${name} ${sentences.join(' ')}`,
  date: (day, month) => `${day} ${MONTHS[month].toLowerCase()}`,
  span: (a, b) => `${a} đến ${b}`,
  onTo: name => `Đi tiếp: ${name}`,
  backToStart: 'Về lại từ đầu',
  shareFriend: 'Gửi cho bạn bè',
  linkCopied: 'Đã chép liên kết',
  makeYours: 'Làm hành trình của bạn',
  makeShort: 'Tạo của bạn', yoursToo: 'Bạn cũng có một năm cùng AI.', seeYours: 'Xem của bạn',
  inMirror: name => `Trong gương: ${name}`,
  period: p => p.replace(/^Q/, 'Quý '),
  openTab: id => `Mở mục ${TABS.find(t => t.id === id).name}`,
  dayWord: () => LABELS.days,
  dayCounts: counts,
  plainDay: (m, c) => `${num(m)} ${LABELS.messages}${c == null ? '' : `, ${num(c)} ${LABELS.changes}`}`,
  weekday: both,
  weekLabel: days => `Các ngày trong tuần: ${days.map(([d, what]) => `${d} ${what}`).join(', ')}.`,
  sunLabel: (on, total) => `Mỗi ngày một tia. ${num(on)} ngày trên đường, trong ${total} ngày.`,
  walked: (on, total) => `${on} ngày trên đường, trong ${total} ngày.`,
  turnMark: (i, date, title, text) => `Bước ngoặt ${i}, ${date}: ${title}. ${text}`,
  turnShown: (date, title, text) => `${date}: ${title}. ${text}`,
  flag: (i, title, date, text) => `${i}. ${title}, ${date}. ${text}`,
  change: (from, to, what) => `Từ ${from} đến ${to} ${what}.`,
  value: (v, of, what) => `${v} ${of && !OF100.test(what) ? `trong ${of} ` : ''}${what}.`,
  hundred: (n, what) => what ? `${num(n)} ${what}` : `${num(n)} trong 100`,
  outOf: (n, max) => `${n} trên ${max}`,
  hourSpan: h => `${h}:00 đến ${h + 1}:00`,
  hourRange: h => `${h}:00 đến ${h + 1}:00`,
  weekHour: (day, h) => `${day}, ${h}:00 đến ${h + 1}:00`,
  clockLabel: night => `${CAPTIONS.clock} ${night}% từ 0:00 đến 6:00.`,
  stretch: (name, days, when) => `${name}: ${days} ngày${when ? `, ${when}` : ''}.`,
  aWeek: n => `Tuần bận nhất: ${num(n)} tin nhắn`,
  startAt: (v, what) => `Đầu năm: ${num(v)} ${what}`,
  nowAt: (v, what) => `Bây giờ: ${num(v)} ${what}`,
  todayAt: (v, what) => `Hiện nay: ${num(v)} ${what}`,
  targetAt: (v, what) => `Mục tiêu: ${num(v)} ${what}`,
  part: (v, words) => `${num(v)} ${words}`,
  ended: (kind, n) => `${count('chats', n)}: ${OUTCOMES[kind].toLowerCase()}.`,
  waiting: n => `${num(n)} đang đợi`,
  stillWaiting: n => `${num(n)} cuộc dừng lại khi AI còn đợi bạn trả lời.`,
  month: (name, what, story) => `${name}: ${what}.${story ? ` ${story}` : ''}`,
  craft: (name, share, values) => `${name}${share ? ', trong 100' : ''}: ${values.map(([p, v]) => `${p} ${v}`).join(', ') || SENTENCES.notMeasured}.`,
  habit: (name, id, first, value, points, max) => `${name}: ${first == null ? value : `từ ${first} đến ${value}`} ${UNITS[id]}. ${points} trên ${max} điểm.`,
  habitNow: (id, first, value) => first == null ? `${value} ${UNITS[id]}` : `lúc đầu ${first}, nay ${value} ${UNITS[id]}`,
  habitRow: (name, points, said) => `${name}: ${points ? `${points}. ` : ''}${said}.`,
  side: (measure, v, percent) => `${measure}: ${num(v)}${percent ? ' trong 100 tin nhắn' : ''}`,
  letter: way => `${way.name}: ${inside(way.means)}`,
  todayIs: m => `Hiện nay: ${num(m.today)} trong ${num(m.of)} ${m.what}`,
  oneThing: (title, step) => `Nếu chỉ làm một việc: ${inside(title)}. ${step}`,
  sparks: (value, all) => `Cả năm có ${num(value)} trên ${num(all)} cuộc trò chuyện làm như vậy.`,
  goalIs: m => `Tốt hơn khi: ${num(m.goal)} trong ${num(m.of)}`,
  sideSaid: (question, way, value, line, close) => `${question} ${way}. ${value}. ${line}.${close ? ' Gần như ở giữa.' : ''}`,
  goal: (title, today, goal) => `${title}: hôm nay ${today}, đích ${goal}.`,
}

// Tiếng Việt không đổi từ khi chỉ có một.
export const ONE = {}
export const unit = (n, label) => label

// Số "trong 100" trên hình Tay nghề là trong 100 cái gì.
export const CRAFT_UNITS = { per_active_day: 'lần lưu bản mới mỗi ngày', with_tests_pct: 'trong 100 lần lưu', fix_pct: 'trong 100 lần lưu', undo_pct: 'trong 100 lần lưu' }

// Danh từ đứng sau con số ngay trên hình.
export const NOUNS = { messages: 'tin nhắn', changes: 'lần lưu bản mới', chats: 'cuộc', lines: 'dòng lệnh', added: 'tính năng' }

export const LABELS = {
  of100: 'trong 100', walked: 'ngày trên đường', messages: 'tin nhắn', changes: 'lần lưu bản mới', chats: 'cuộc trò chuyện',
  turn: 'Lần đổi cách làm', busyDay: 'một ngày nhiều việc', quietDay: 'một ngày ít việc', busyWeekday: 'ngày bận hơn', quietWeekday: 'ngày vắng hơn', waiting: 'AI đợi bạn trả lời', more: 'Mở', to: 'đến', points: 'điểm',
  sun: 'Mỗi ngày một tia.', week: 'Các ngày trong tuần:', saved: 'Số lần lưu bản mới của phần mềm', chatsName: 'Số cuộc trò chuyện', habits: 'Bảy thói quen khi làm việc với AI', type: 'Kiểu người lữ hành',
  calendar: 'Ngày làm và ngày nghỉ', rest: 'nghỉ', quiet: 'ít việc hơn', busy: 'nhiều việc hơn',
  busyHours: 'Giờ hay làm trong tuần', walkRest: 'Đợt làm và đợt nghỉ', aWeek: 'tin nhắn một tuần',
  clock: 'Giờ làm trong ngày', night: 'đêm', atNight: 'từ 0:00 đến 6:00',
  walks: 'Đợt làm liền dài nhất', rests: 'Đợt nghỉ dài nhất', days: 'ngày', day: 'ngày', turns: 'Những lần đổi cách làm', previous: 'Trước', next: 'Sau',
  months: 'Những gì làm được mỗi tháng', year: 'Những ngày đã làm', hours: 'Tin nhắn theo giờ', weekName: 'Việc theo ngày trong tuần', who: 'Kiểu người lữ hành', code: 'Phần mềm đã viết', features: 'Tính năng mới', lines: 'dòng lệnh viết thêm', added: 'tính năng đã thêm',
  outcomes: 'Kết quả các cuộc trò chuyện', done: 'Xong', mostly: 'Gần xong', notDone: 'Chưa xong', talk: 'Chỉ trò chuyện',
  craft: 'Cách làm phần mềm đã khác đi', per_active_day: 'Số lần lưu bản mới mỗi ngày', with_tests_pct: 'Bản mới có phần tự dò lỗi', fix_pct: 'Bản mới để chữa lỗi', undo_pct: 'Sửa hỏng, phải quay lại bản cũ',
  sides: 'Bốn cách làm việc', closeCall: 'Gần như ở giữa', told: 'Bạn tự trả lời', line: 'Mốc để xếp bên', companion: 'Kiểu người bù cho bạn', gift: 'Điểm hay của kiểu này', shadow: 'Chỗ kiểu này dễ vấp',
  you: 'Cách làm việc năm nay', then: 'Bảy thói quen khi làm việc với AI', proof: 'Số liệu đằng sau kết quả', lights: 'Những khoảnh khắc làm tốt', stones: 'Những lần vấp đáng nhớ', wasThen: 'đầu năm', strengths: 'Điểm mạnh', shadows: 'Chỗ nên sửa và cách sửa', strength: 'Điểm mạnh', weakness: 'Điểm yếu', advice: 'Lời khuyên', weak: 'yếu', strong: 'mạnh', before: 'đầu năm', now: 'bây giờ', start: 'đầu năm', unlit: 'chưa sáng', of: 'trên', questions: 'Ba câu hỏi để tự nghĩ', ask: 'Trả lời mấy câu này để biết kiểu người',
  lesson: 'Bài học', happened: 'Chuyện đã xảy ra', why: 'Vì sao nên sửa', steps: 'Cách sửa', instead: 'Thay vì viết', write: 'Hãy viết', paste: 'Chép câu này, dán vào cuối yêu cầu tiếp theo', better: 'Khi đã tốt hơn', check: 'Xem lại sau', doing: 'Đang làm tốt', practise: 'Nên tập thêm', todo: 'Nên làm gì', maybe: 'Có thể vì', learn: 'Học được gì ở họ', scene: 'Chuyện là thế này', did: 'Người lữ hành đã làm gì', result: 'Nhờ vậy', keep: 'Vì sao đáng giữ', again: 'Làm lại thế nào', cost: 'Mất gì', sign: 'Dấu hiệu để nhận ra sớm', conclusion: 'Kết luận', allInAll: 'Tóm lại', lessons: 'Ba bài học và cách sửa', goals: 'Con số muốn đạt', today: 'Hiện nay', goal: 'Khi đã tốt hơn', carry: 'Câu chép lại để dùng', copy: 'Chép', copied: 'Đã chép', byHand: 'Bôi đen rồi tự chép',
}
export const UNITS = { clear: 'trong 100 tin nhắn', proof: 'trong 100 tin nhắn', understand: 'trong 100 tin nhắn', plan: 'trong 100 tin nhắn', wrong: 'trong 100 tin nhắn', control: 'lần dừng hay sửa trong 100 tin nhắn', focus: 'dự án một ngày' }

export const PAGE = {
  title: 'Một năm cùng AI', skip: 'Đến phần nội dung', brand: 'RotexAI, về mục Nhìn lại', trail: 'Các mục của câu chuyện',
  day: 'Xem cảnh ban ngày', night: 'Xem cảnh ban đêm', other: 'VI / EN: xem bản tiếng Anh', soundOn: 'Bật tiếng', soundOff: 'Tắt tiếng', loading: 'Chưa có số liệu cho năm này. Hãy chạy journey.py trước.',
}

const WHAT = { 'an e-mail address': 'một địa chỉ thư', 'a web address': 'một địa chỉ web', 'a path or file name': 'một đường dẫn hay tên tệp', 'an IP address': 'một địa chỉ IP', HTML: 'mã HTML',
  'a login key': 'một khóa đăng nhập', 'a control or hidden character': 'một ký tự ẩn', 'a word with letters of two alphabets': 'một từ trộn hai bảng chữ cái', 'a phone or other long number': 'một số điện thoại hay dãy số dài', 'a project name': 'tên một dự án', 'your own name': 'tên của bạn' }
export const SHARE = {
  facts: { days_on: 'ngày trên đường', longest_walk: 'ngày đi liền', longest_rest: 'ngày nghỉ liền', chats: 'cuộc trò chuyện', messages: 'tin nhắn', talk_hours: 'giờ trò chuyện', features: 'tính năng thêm vào', commits: 'lần lưu bản mới' },
  made: 'Làm cùng RotexAI', myYear: 'Một năm cùng AI', myRoad: 'Chặng đường cùng AI', drawFailed: 'Chưa vẽ được hình.',
  open: 'Chia sẻ', heading: 'Chuẩn bị chia sẻ', close: 'Đóng', back: 'Quay lại', next: 'Tiếp', others: 'Người khác sẽ thấy gì', private: 'Tin nhắn, tên dự án và khóa của bạn không bao giờ có trên đó.',
  stumbles: 'Cho người khác xem những lần vấp ngã?', yes: 'Có', no: 'Không',
  prepare: 'Chuẩn bị', cover: 'Bìa của bạn', coverPicture: 'Hình bìa của bạn', titleField: 'Tên bìa', pick: 'Chọn ba con số',
  checking: 'Đang soát lại câu chữ', moment: 'Chờ một chút.', silent: 'Chương trình xem trang không trả lời. Hãy chạy lại.', failed: () => 'Chưa làm được trang. Hãy nhờ AI của bạn kiểm tra.',
  named: { turns: 'Bước ngoặt', glimmers: 'Đốm sáng', stumbles: 'Vấp ngã', lessons: 'Bài học', goals: 'Đích đến', questions: 'Câu hỏi', carry: 'Câu để sao chép', strengths: 'Điểm mạnh', weaknesses: 'Điểm yếu', advice: 'Lời khuyên' },
  coverTitle: 'Tên bìa của bạn', headline: 'Dòng tiêu đề', verdict: kind => `Nhìn lại, ${CONCLUSION[kind]}`,
  finding: tab => `Điều rút ra ở mục ${tab}`, month: i => MONTHS[i] || 'Một tháng', ownStory: 'Chuyện của bạn', ownSummary: 'Lời tóm của bạn', somePart: 'Một phần chuyện của bạn',
  hit: (name, what, isTitle) => `${name} ${what === 'words that are too long' ? 'dài quá' : what.startsWith('it repeats') ? 'lặp lại điều bạn không cho xem' : `có ${WHAT[what] || 'điều không nên chia sẻ'}`}. ${isTitle ? 'Hãy đổi tên bìa.' : 'Hãy nhờ AI của bạn sửa.'}`,
  nothing: 'Chưa làm gì cả', again: 'Thử lại', go: 'Tiếp tục', changeFirst: 'Nhờ AI của bạn sửa, rồi chuẩn bị lại.', left: n => `Còn ${num(n)} chỗ cần trả lời`,
  out: 'Bỏ ra', change: 'Sửa lại', keep: 'Giữ', keepRest: 'Giữ hết phần còn lại',
  stillTells: 'Chỗ này có còn nhắc đến lần vấp ngã không?',
  points: falls => `Có thể đang nhắc đến ${falls.map(f => `“${f}”`).join(' và ')}, chuyện bạn không đưa ra.`,
  realMoment: 'Một khoảnh khắc thật trong các cuộc trò chuyện. Đọc lại một lần.', inLang: { en: 'Bản tiếng Anh', vi: 'Bản tiếng Việt' },
  otherReads: { en: 'Bản tiếng Anh của phần này mới là bản giống chuyện đó.', vi: 'Bản tiếng Việt của phần này mới là bản giống chuyện đó.' },
  unread: 'AI của bạn chưa đối chiếu phần này với các lần vấp.', reading: 'Lời dưới một hình',
  names: 'Mấy tên này có riêng tư không?', namesHow: 'Nếu có tên riêng tư, hãy nhờ AI của bạn bỏ đi. Không có thì tiếp tục.',
  more: n => `Còn ${num(n)} chỗ nữa dùng cùng từ hay con số đó. Hãy xem lại trong bản xem trước.`,
  ready: 'Xong rồi', day: 'Ngày', night: 'Đêm', world: 'Cảnh', sharedPage: 'Trang chia sẻ',
  notYet: 'Chưa có gì lên mạng.', done: 'Đóng lại',
  publish: {
    sent: 'Trang của bạn và hình bìa được gửi lên RotexAI. Tin nhắn và tệp riêng của bạn không bao giờ được gửi.',
    go: 'Đăng lên RotexAI', update: 'Cập nhật trang',
    heading: 'Đang đăng', steps: { signin: 'Đăng nhập', place: 'Tạo chỗ cho trang', sending: 'Gửi trang lên', building: 'Dựng trang', ready: 'Xong' },
    signin: 'Đăng nhập ở thẻ RotexAI vừa mở. Bạn có thể lập tài khoản miễn phí ở đó.', signinOpen: 'Mở trang đăng nhập',
    away: 'Bạn đóng khung này cũng được. Việc đăng vẫn chạy, bấm Chia sẻ để xem tới đâu.', stop: 'Dừng lại', stopping: 'Đang dừng\u2026', asking: 'RotexAI hỏi bạn một câu.', preparing: 'RotexAI đang chuẩn bị chỗ cho trang của bạn. Có thể mất một hai phút.',
    asks: {
      access: 'Trước lần đăng đầu tiên, RotexAI nhờ bạn xác nhận ai được làm gì ở đó. Chọn Có không đổi quyền của ai.',
      publish: 'RotexAI hỏi bạn trước khi đưa bất cứ gì lên.',
      account: name => `Đăng vào tài khoản ${name}. Chưa có gì được gửi đi. Đúng tài khoản của bạn không?`,
      shared: 'Bạn có một dự án tên Year with AI mà có thể có người khác ở trong. Ai ở trong đó đều mở được trang của bạn. Dùng dự án đó, hoặc tạo dự án mới.',
      cover: 'Trang đã lên. Người khác đang đọc được trang, nên RotexAI hỏi bạn trước khi đổi bìa. Chọn Không thì bìa cũ được giữ.',
      project: 'Tài khoản của bạn hết chỗ cho dự án mới. Chọn một dự án có sẵn. Ai ở trong dự án đó đều mở được trang của bạn.',
    },
    useIt: 'Dùng dự án này', sendIt: 'Đúng, gửi đi', newProject: 'Tạo dự án mới', elsewhere: 'Lần đăng này được bấm ở một thẻ khác. Hãy trả lời ở thẻ đó, hoặc dừng ở đây rồi đăng lại.', done: 'Trang của bạn đã lên RotexAI', updated: 'Trang của bạn đã được cập nhật', same: 'Trang không có gì khác lần trước.',
    readers: { me: 'Lúc này chỉ mình bạn mở được trang.', project: 'Người ngoài dự án của trang chưa mở được.', members: n => `Trang dành cho ${num(n)} người trong dự án, người ngoài chưa mở được.`, signed_in: 'Ai đăng nhập RotexAI cũng mở được trang.', public: 'Ai có đường dẫn cũng mở được trang.', outside: 'Người ngoài dự án đã mở được trang.' },
    letThem: 'Muốn bạn bè đọc được, hãy mở RotexAI, chọn “Ai đăng nhập cũng xem được” rồi bấm “Lưu”. RotexAI có thể hỏi bạn đăng nhập thêm một lần.',
    open: 'Mở RotexAI', link: 'Đường dẫn của bạn',
    scan: { wait: 'Mã QR hiện ở đây khi trang sẵn sàng', picture: 'Mã QR của trang bạn', after: 'Bạn bè mở được sau bước đó trên RotexAI.', signed_in: 'Bạn bè đăng nhập RotexAI quét là đọc được.', public: 'Ai quét mã này cũng đọc được.', outside: 'Người ngoài dự án đã mở được trang.', unsure: 'Nếu bạn bè chưa mở được, hãy chọn ai được đọc trên RotexAI.' }, copy: 'Sao chép', copied: 'Đã sao chép', noCover: 'Trang đã lên, nhưng chưa đặt được hình bìa.', keptCover: 'Trang đã lên. Bìa vẫn như cũ.', unshownCover: 'Trang đã lên. RotexAI hỏi về bìa theo cách trang này không hiện được, nên đã trả lời Không.',
    failed: 'Chưa đăng được', says: 'RotexAI báo:', confirm: 'Mở RotexAI để đồng ý',
    why: {
      denied: 'Bạn chưa cho phép nên chưa có gì được đăng. Khi nào sẵn sàng thì bấm lại.',
      signin: 'Đăng nhập chưa được. Hãy thử lại.',
      signin_timeout: 'Chờ lâu mà chưa đăng nhập nên đã dừng. Hãy thử lại.',
      signed_out: 'RotexAI đã đăng xuất máy này. Hãy thử lại và đăng nhập.',
      declined: 'Bạn đã chọn Không nên chưa có gì được đăng. Khi nào sẵn sàng thì bấm lại.',
      no_answer: 'Câu hỏi chưa được trả lời kịp nên chưa có gì được đăng. Hãy thử lại.',
      pending: 'RotexAI vẫn đang chờ bạn đồng ý. Hãy đồng ý trên RotexAI trong vòng 24 giờ.',
      no_place: 'Tài khoản của bạn hết chỗ cho dự án mới. Hãy xóa một dự án trên RotexAI hoặc nâng gói, hoặc thử lại và chọn một dự án có sẵn.',
      plan_limit: 'Tài khoản của bạn đã đầy. Hãy dọn bớt trên RotexAI hoặc nâng gói rồi thử lại.',
      build_hours: 'Bạn đã dùng hết thời gian dựng trang trên RotexAI trong đợt này.',
      writes_off: 'Dự án này không cho công cụ AI thay đổi. Hãy bật trong mục Team của dự án trên RotexAI rồi thử lại.',
      create_off: 'Tài khoản của bạn không cho công cụ AI tạo dự án. Hãy bật trong phần cài đặt của RotexAI rồi thử lại.',
      suspended: 'Tài khoản này đang bị khóa. Hãy liên hệ RotexAI.',
      build_failed: 'RotexAI chưa dựng được trang. Nếu trước đó đã có trang thì trang cũ vẫn còn.',
      slow: 'Dựng trang lâu hơn thường lệ. Việc này vẫn tự chạy. Vài phút nữa bấm thử lại để lấy đường dẫn.',
      offline: 'Không kết nối được RotexAI. Hãy kiểm tra mạng rồi thử lại, việc đăng sẽ làm tiếp từ chỗ dừng.',
      busy: 'RotexAI đang bận với trang này. Chờ một lát rồi thử lại.',
      access: 'RotexAI chưa chấp nhận phần ai được mở. Hãy thử lại.',
      gone: 'Có thứ trên RotexAI đã bị xóa. Hãy thử lại.',
      name_taken: 'Bạn đã có các trang trùng tên này. Hãy quay lại và đổi tên bìa.',
      bad_address: 'Địa chỉ đó không phải của RotexAI nên không gửi gì tới đó.',
      no_page: 'Trang chưa sẵn sàng. Hãy quay lại và chuẩn bị lại.',
      no_cover: 'Chưa vẽ được hình bìa. Hãy quay lại và chuẩn bị lại.',
      changed: 'Trang đã được chuẩn bị lại ở nơi khác. Hãy xem lại bản xem trước một lần nữa.',
      unreadable: 'RotexAI hỏi một câu trang này không hiện được đầy đủ, nên đã trả lời Không. Câu đó chưa đăng gì cả.',
      not_ready: 'Dự án đã được tạo trên RotexAI nhưng chưa sẵn sàng. Chờ một phút rồi đăng lại, việc đăng sẽ làm tiếp với đúng dự án đó.',
      cancelled: 'Bạn đã dừng. Nếu bạn đã đồng ý trước đó thì RotexAI có thể vẫn làm xong.',
      failed: 'Có gì đó trục trặc. Hãy thử lại.',
    },
  },
}
