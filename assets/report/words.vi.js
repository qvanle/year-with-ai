// Lời cố định của trang bằng tiếng Việt: cùng tên, cùng khóa và cùng hàm với words.js. Mỗi tên chỉ viết ở một chỗ.
export const TABS = [
  { id: 'recap', name: 'Nhìn lại', day: 'Một năm. Đủ mọi khúc quanh của con đường.', night: 'Ngồi bên bếp lửa. Năm vừa rồi đã đi thế này.' },
  { id: 'journey', name: 'Hành trình', day: 'Đường đã mở. Xem người lữ hành đi được bao xa.', night: 'Đếm những chiếc đèn lồng. Mỗi chiếc là một ngày trên đường.' },
  { id: 'achievements', name: 'Mang về', day: 'Mở tay nải ra. Đây là những thứ người lữ hành mang về.', night: 'Dưới ánh đèn, người lữ hành bày ra của cải trong một năm.' },
  { id: 'glimmers', name: 'Đốm sáng', day: 'Có những khoảnh khắc bắt được nắng.', night: 'Đứng yên nhé. Đom đóm đang bay ra.' },
  { id: 'stumbles', name: 'Vấp ngã', day: 'Không phải bước nào cũng vững.', night: 'Coi chừng rễ cây. Người lữ hành từng ngã ở đây.' },
  { id: 'wisdom', name: 'Đúc kết', day: 'Những điều con đường dạy.', night: 'Những điều khu rừng thì thầm.' },
  { id: 'character', name: 'Chân dung', day: 'Ai đã đi con đường này?', night: 'Nhìn xuống mặt nước. Ai đang nhìn lại?' },
]

// Chưa đủ 11 tháng thì không gọi là một năm.
export const short = months => months < 11
export const title = months => short(months) ? 'Một chặng đường' : 'Một năm'
export function opening(id, world, months = 12) {
  const line = TABS.find(t => t.id === id)[world]
  return short(months) ? line.replace('Một năm', 'Một chặng đường').replace('Năm vừa rồi', 'Chặng vừa rồi').replace('trong một năm', 'trên chặng đường') : line
}

export const FAMILIES = {
  skywatchers: { name: 'Hội Ngắm Trời', about: 'tính trước và tò mò' },
  roadmakers: { name: 'Hội Đắp Đường', about: 'tính trước và làm cho xong' },
  wanderers: { name: 'Hội Rong Chơi', about: 'đi trước và tò mò' },
  riders: { name: 'Hội Phi Ngựa', about: 'đi trước và làm cho xong' },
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
  begin: { question: 'Bạn bắt đầu thế nào?', measure: 'Tin nhắn tính đường trước', line: 'Bản đồ từ 8%', ask: 'Trước khi làm, bạn vạch đường trước hay cứ đi đã?',
    ways: { M: { name: 'Bản đồ', means: 'Tính đường trước' }, P: { name: 'Bước chân', means: 'Cứ đi đã' } } },
  lead: { question: 'Bạn dẫn dắt thế nào?', measure: 'Số bước AI làm sau mỗi tin, ở cuộc giữa', line: 'Buông tay từ 8', ask: 'Bạn chỉ lối cho AI sau vài bước, hay để nó đi xa?',
    ways: { C: { name: 'Kề bên', means: 'Đi sát từng đoạn' }, F: { name: 'Buông tay', means: 'Để AI đi xa' } } },
  look: { question: 'Bạn tìm điều gì?', measure: 'Tin nhắn hỏi cho hiểu', line: 'Tò mò từ 20%', ask: 'Bạn hay hỏi vì sao, làm thế nào, hay đi thẳng đến kết quả?',
    ways: { W: { name: 'Tò mò', means: 'Hỏi vì sao, làm thế nào' }, H: { name: 'Hái quả', means: 'Nhắm vào kết quả' } } },
  move: { question: 'Bạn đi theo nhịp nào?', measure: 'Số dự án mỗi ngày', line: 'Dòng sông đến 2', ask: 'Ngày thường, bạn làm một dự án hay nhiều?',
    ways: { R: { name: 'Dòng sông', means: 'Mỗi lúc một việc' }, B: { name: 'Làn gió', means: 'Nhiều việc cùng lúc' } } },
}

export const SKY = {
  sun: { name: 'Mặt trời', under: 'dưới nắng', means: 'Phần lớn tin nhắn gửi từ 6:00 đến 18:00.' },
  moon: { name: 'Mặt trăng', under: 'dưới trăng', means: 'Ít nhất một nửa tin nhắn gửi từ 18:00 đến 6:00.' },
}
export const typeName = (code, sky) => `${TYPES[code].name}, ${SKY[sky].under}`

export const FIRST_STEPS = { name: 'Bước Chân Đầu', line: 'Vừa mới rời làng.', why: 'Sau 14 ngày trên đường sẽ có kiểu người.' }

export const HABITS = {
  clear: { name: 'Nói rõ điều cần', short: 'Nói rõ', question: 'Tin nhắn có nêu kết quả, giới hạn hay lý do không?' },
  proof: { name: 'Đòi bằng chứng', short: 'Bằng chứng', question: 'Có bảo chạy thử hay kiểm tra không?' },
  understand: { name: 'Hỏi cho hiểu', short: 'Vì sao', question: 'Có hỏi vì sao, làm thế nào không?' },
  plan: { name: 'Tính trước khi làm', short: 'Tính trước', question: 'Có kế hoạch trước khi bắt tay không?' },
  wrong: { name: 'Lên tiếng khi sai', short: 'Lên tiếng', question: 'Thấy sai thì có nói không?' },
  control: { name: 'Cầm lái', short: 'Cầm lái', question: 'Có dừng hay sửa khi AI đang làm không?' },
  focus: { name: 'Chuyên tâm', short: 'Chuyên tâm', question: 'Một ngày làm mấy dự án?' },
}

export const CAPTIONS = {
  clock: 'Tin nhắn gửi vào giờ nào trong ngày.',
}

export const SENTENCES = {
  notMeasured: 'Chỗ này chưa đo được.',
  warning: 'Làm ngay hôm nay',
}

// Mỗi hình có hai dòng: `say` kể về người lữ hành này, `read` chỉ cách xem.
const n0 = v => v.toLocaleString('vi-VN')
// Tên đứng giữa câu: chữ hoa đầu một từ thường thì hạ xuống.
const inside = t => /^.\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t
const most = l => l.trim().split(/\s+/).length <= 18
const THINGS = { changes: 'thay đổi', chats: 'cuộc trò chuyện', messages: 'tin nhắn' }
const verdict = read => ({ say: n => n.text, read: n => n.explain || read[n.kind] })
export const CHARTS = {
  sun: { say: n => n.shared ? (n.short ? 'Chặng nào bận đều hiện ở đây.' : `${n.quiet} là tháng vắng nhất của con đường.`) : n.short ? `Đến nay đã đi ${n0(n.on)} trên ${n0(n.total)} ngày.` : `Đã đi ${n0(n.on)} trên ${n0(n.total)} ngày. ${n.quiet} vắng nhất.`,
    read: () => 'Mỗi tia là một ngày. Tia dài thì bận.' },
  good: verdict({ change: 'Trái là đầu, phải là nay. Cao là nhiều.', share: 'Trăm chấm. Chấm đặc là những lần làm tốt.', count: 'Mỗi chấm là một lần làm hay.' }),
  gap: verdict({ change: 'Trái là trước, phải là nay. Cao là nhiều.', share: 'Trăm chấm. Đếm những chấm đặc.', count: 'Mỗi chấm là một lần hụt.' }),
  next: verdict({ change: 'Người đi là hôm nay. Lá cờ là đích.', share: 'Trăm chấm. Chấm đặc là mức đích.', count: 'Mỗi chấm là một bước tới đích.' }),
  hours: { say: n => n.shared ? `Tin nhắn đến nhiều nhất lúc ${n.peak}:00.` : `${n.short ? 'Đến nay đông' : 'Đông'} nhất lúc ${n.peak}:00, ${n.night}% sau nửa đêm.`,
    read: () => 'Mỗi nan là một giờ. Nan dài, tin nhiều.' },
  week: { say: n => n.short ? `Đến nay ${n.best} bận nhất.` : `${n.best} bận nhất, ${n.low} vắng nhất.`,
    read: () => 'Mỗi cột là một thứ. Cột cao thì bận.' },
  months: { say: n => n.shared ? `${n.best} là tháng lớn nhất.` : n.short ? `${n.best} nhiều nhất đến nay: ${TEXT.count(n.what, n.value)}.` : `${n.best} lớn nhất, với ${TEXT.count(n.what, n.value)}.`,
    read: n => `Mỗi cột một tháng. Cao là nhiều ${THINGS[n.what]}.` },
  endings: { say: n => `${n0(n.done)} trên ${n0(n.chats)} cuộc đã xong, ${n0(n.waiting)} cuộc còn đợi.`,
    read: () => 'Mỗi chấm một cuộc. Hình cho biết kết cục.' },
  habits: { say: n => { if (!n.best) return 'Chưa thói quen nào thắp sáng.'; const weak = `${n.weak} còn lớn thêm được nhiều nhất.`, both = `${n.best} đi xa nhất. ${weak}`; return most(both) ? both : weak },
    read: n => n.start ? 'Càng ra ngoài càng mạnh. Nét đứt là đầu.' : 'Càng ra ngoài càng mạnh.' },
  calendar: { say: n => !n.date ? 'Làm và nghỉ, ngày qua ngày.' : n.short ? `Đến nay ${n.date} đầy việc nhất.` : `${n.date} là ngày đầy việc nhất năm.`,
    read: () => 'Mỗi ô một ngày. To và đậm thì bận.' },
  weekhours: { say: n => n.day ? `${n.day} lúc ${n.hour}:00 là giờ đông nhất${n.short ? ' đến nay' : ''}.` : 'Tin nhắn trong tuần, theo từng giờ.',
    read: () => 'Mỗi chấm một giờ. Chấm to, tin nhiều.' },
  walks: { say: n => n.shared ? 'Đi và nghỉ đều có những quãng dài.' : `${n.short ? 'Đến nay đi' : 'Đi'} liền lâu nhất ${n0(n.walk)} ngày, nghỉ ${n0(n.rest)} ngày.`,
    read: () => 'Chấm nối là ngày làm. Chấm rỗng là nghỉ.' },
  turns: { say: n => `${n0(n.count)} bước ngoặt${n.short ? ' đến nay' : ''}, đầu tiên vào ${n.month.toLowerCase()}.`,
    read: () => 'Tin nhắn từng tuần. Cờ đánh dấu bước ngoặt.' },
  made: { say: n => !n.code ? `${n0(n.chats)} cuộc trò chuyện trong ${n0(n.months)} tháng${n.short ? ' đến nay' : ''}.` : n.shared ? 'Đây là những gì đã làm, từng tháng.' : `Thêm ${n0(n.features)} tính năng qua ${n0(n.commits)} lần lưu.`,
    read: n => n.code ? 'Cột cao thêm nhiều. Chạm tháng để nghe chuyện.' : 'Cột cao là đầy. Chạm tháng để nghe chuyện.' },
  ends: { say: n => `${n.pct} trên 100 cuộc đã xong hay gần xong.`,
    read: () => 'Cả thanh là mọi cuộc. Rộng là nhiều.' },
  craft: { say: n => n.to == null ? 'Cách làm thay đổi đã đi thế nào.' : `Thay đổi có kiểm thử: từ ${n.from} lên ${n.to} trên 100.`,
    read: () => 'Mỗi đường chạy từ quý đầu đến nay.' },
  kind: { say: n => n.family ? `Một trong 16 kiểu người. ${n.family} ${n.about}.` : n.first ? 'Sau 14 ngày trên đường sẽ có kiểu người.' : 'Chưa có kiểu người. Còn mặt chưa trả lời.',
    read: () => 'Huy hiệu và bốn chữ cái chỉ kiểu người.' },
  sides: { say: n => n.close ? `${4 - n.close} trên 4 mặt đã rõ, ${n.name} còn sát vạch.` : 'Cả 4 mặt đều rõ, cách xa vạch giữa.',
    read: () => 'Chấm càng xa giữa, nghiêng càng rõ.' },
  habitlines: { say: n => !n.lit ? 'Chưa thói quen nào thắp sáng.' : n.start ? `${n.grew} trên ${n.lit} thói quen đã lớn hơn lúc đầu.` : `${n.lit} trên 7 thói quen đã sáng${n.short ? ' đến nay' : ''}.`,
    read: n => n.start ? 'Vòng là lúc đầu, chấm là nay. Phải là mạnh.' : 'Càng sang phải càng mạnh.' },
  mate: { say: n => n.say, read: () => 'Cho vui thôi, không đo.' },
  strengths: { say: n => !n.own ? `${n.count} điểm mạnh này đi cùng kiểu người.` : n.value == null ? `${n.title} đứng đầu trong ${n.count} điểm.` : `${n.title} đứng đầu, đạt ${n.value}${n.of ? ` trên ${n.of}` : ` ${n.unit}`}.`,
    read: n => n.own ? 'Mỗi hình vẽ từ con số của nó.' : 'Những điều này không đếm từ năm nay.' },
  shadows: { say: n => n.own ? `${n0(n.count)} chỗ có thể làm tốt hơn, mỗi chỗ một bước.` : `${n0(n.count)} bóng râm của kiểu người, kèm lời khuyên.`,
    read: () => 'Đường nối bóng râm với lời khuyên.' },
  lights: { say: n => `${n0(n.count)} khoảnh khắc đẹp. Sáng nhất: ${inside(n.title)}.`,
    read: () => 'Đốm to là đáng kể nhất. Mỗi tia là một.' },
  stones: { say: n => `${n0(n.count)} chỗ khó. Khó nhất: ${inside(n.title)}.`,
    read: () => 'Đá to là đáng kể nhất. Mỗi sỏi là một.' },
  lessons: { say: n => `${n0(n.count)} bài học rút ra từ ${n.short ? 'chặng đường' : 'năm'} này.`,
    read: () => 'Xám là trước, xanh là nay. Chạm để đọc.' },
  goals: { say: n => `${n0(n.count)} đích đến, đều tính từ con số hôm nay.`,
    read: () => 'Chấm là hôm nay. Lá cờ là đích.' },
  type: { say: n => n.ways ? `${n.name} đi theo lối ${n.ways.slice(0, 3).join(', ')} và ${n.ways[3]}.` : n.first ? 'Sau 14 ngày trên đường sẽ có kiểu người.' : 'Chưa có kiểu người. Còn mặt chưa trả lời.',
    read: n => n.ways ? 'Bốn chữ, bốn lối làm việc. Không lối nào hơn.' : 'Kiểu người cho biết cách làm việc với AI.' },
}
export const fits = (mate, name) => mate[0] === 'P' ? `Bắt tay làm ngay khi ${name} còn đang tính đường.` : `Tính đường cẩn thận khi ${name} đã cất bước.`

export const ENDS = {
  recap: () => 'Ngày bận là ngày nhiều tin nhắn và nhiều lần lưu. Đây không phải bài thi.',
  journey: () => 'Vì sao đổi là cách hiểu, chưa chắc là sự thật. Nghỉ cũng là đi đường.',
  achievements: n => n.code ? 'Nhiều mã hơn chưa chắc quý hơn, và giờ tiết kiệm được thì không đo được.' : 'Tháng bận chưa chắc đã là tháng hay hơn.',
  glimmers: () => 'Đây là cách người lữ hành làm việc, không phải thứ đã làm ra.',
  stumbles: () => 'Vấp ngã nói về cách làm, không bao giờ nói về giá trị con người.',
  wisdom: () => 'Vì sao đổi là cách hiểu, chưa chắc là sự thật.',
  character: n => n.guess ? 'Mới đoán thôi cho đến khi đủ 200 tin nhắn. Không phải bài trắc nghiệm tính cách.' : n.unlit ? 'Không phải trắc nghiệm tính cách. Đọc đầy đủ sẽ thắp các thói quen còn lại.'
    : 'Không phải trắc nghiệm tính cách. Các vạch thói quen được chọn riêng cho bản nhìn lại này.',
}
export const OUTCOMES = { done: 'Xong', mostly: 'Gần xong', notDone: 'Dở dang', talk: 'Trò chuyện', waiting: 'Đang đợi' }

export const EMPTY = {
  story: 'Câu chuyện chưa được viết. Hãy nhờ AI của bạn viết.',
  code: 'Chưa thấy mã đã lưu. Đếm mã trong một thư mục có git để lấp chỗ này.',
  craft: 'Chưa đủ mã để so sánh. Lưu thêm thay đổi sẽ có.',
  quests: 'Chưa đọc cuộc trò chuyện nào. Đọc đầy đủ sẽ lấp chỗ này.',
  habits: 'Các thói quen chưa sáng. Nhờ đọc đầy đủ để thắp lên.',
  type: 'Chưa có kiểu người. Trả lời câu hỏi về các mặt còn thiếu để biết.',
  turns: 'Chưa có bước ngoặt. Đường dài hơn sẽ lộ ra.',
  months: 'Chưa có tháng nào để xem. Lịch sử dài hơn sẽ lấp chỗ này.',
  glimmers: 'Chưa có đốm sáng. Khi câu chuyện được viết, chúng sẽ hiện ra.',
  stumbles: 'Không tìm thấy vấp ngã nào trong lịch sử này.',
  kept: 'Người lữ hành giữ những lần vấp ngã ở nhà.',
  lessons: 'Chưa có bài học. Khi câu chuyện được viết, chúng sẽ hiện ra.',
  goals: 'Chưa có đích đến. Hãy cùng AI của bạn đặt vài đích.',
}

export const CONCLUSION = { good: 'Tốt hơn', gap: 'Còn yếu', next: 'Bước tới' }

export const FINDINGS = {
  journey: n => `Người lữ hành đã đi ${n0(n.on)} trên ${n0(n.total)} ngày.`,
  changes: n => `Người lữ hành đã lưu ${n0(n.changes)} thay đổi và thêm ${n0(n.features)} tính năng.`,
  chats: n => `Người lữ hành đã đi qua ${n0(n.chats)} cuộc trò chuyện.`,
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
export const OF100 = /\btrên 100(?!\d)/                      // đơn vị hay đích của câu chuyện nói đây là phần trăm

const count = (kind, n) => `${num(n)} ${LABELS[kind]}`
const counts = (m, c) => [m && count('messages', m), c && count('changes', c)].filter(Boolean).join(', ') || LABELS.rest
const both = (m, c) => c == null ? count('messages', m) : `${count('messages', m)}, ${count('changes', c)}`
export const TEXT = {
  count,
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
  value: (v, of, what) => `${v} ${of && !OF100.test(what) ? `trên ${of} ` : ''}${what}.`,
  hundred: n => `${num(n)} trên 100`,
  outOf: (n, max) => `${n} trên ${max}`,
  hourSpan: h => `${h}:00 đến ${h + 1}:00`,
  hourRange: h => `${h}:00 đến ${h + 1}:00`,
  weekHour: (day, h) => `${day}, ${h}:00 đến ${h + 1}:00`,
  clockLabel: night => `${CAPTIONS.clock} ${night}% từ 0:00 đến 6:00.`,
  stretch: (name, days, when) => `${name}: ${days} ngày${when ? `, ${when}` : ''}.`,
  aWeek: n => `${n} tin nhắn một tuần`,
  ended: (kind, n) => `${count('chats', n)}: ${OUTCOMES[kind].toLowerCase()}.`,
  waiting: n => `${num(n)} ${OUTCOMES.waiting.toLowerCase()}`,
  stillWaiting: n => `${count('chats', n)} đang đợi bạn.`,
  month: (name, what, story) => `${name}: ${what}.${story ? ` ${story}` : ''}`,
  craft: (name, share, values) => `${name}${share ? ', trên 100' : ''}: ${values.map(([p, v]) => `${p} ${v}`).join(', ') || SENTENCES.notMeasured}.`,
  habit: (name, id, first, value, points, max) => `${name}: ${first == null ? value : `từ ${first} đến ${value}`} ${UNITS[id]}. ${points} trên ${max} điểm.`,
  habitNow: (id, first, value) => first == null ? `${value} ${UNITS[id]}` : `lúc đầu ${first}, nay ${value} ${UNITS[id]}`,
  habitRow: (name, points, said) => `${name}: ${points ? `${points}. ` : ''}${said}.`,
  side: (measure, v, percent) => `${measure}: ${num(v)}${percent ? '%' : ''}`,
  sideSaid: (question, way, value, line, close) => `${question} ${way}. ${value}. ${line}.${close ? ' Sát vạch.' : ''}`,
  goal: (title, today, goal) => `${title}: hôm nay ${today}, đích ${goal}.`,
}

// Tiếng Việt không đổi từ khi chỉ có một.
export const ONE = {}
export const unit = (n, label) => label

export const LABELS = {
  of100: 'trên 100', walked: 'ngày trên đường', messages: 'tin nhắn', changes: 'thay đổi đã lưu', chats: 'cuộc trò chuyện',
  turn: 'Bước ngoặt', busyDay: 'một ngày bận', quietDay: 'một ngày vắng', busyWeekday: 'thứ bận hơn', quietWeekday: 'thứ vắng hơn', waiting: 'đang đợi bạn', more: 'Mở', to: 'đến', points: 'điểm',
  sun: 'Mỗi ngày một tia.', week: 'Các ngày trong tuần:', saved: 'Thay đổi', chatsName: 'Trò chuyện', habits: 'Thói quen', type: 'Kiểu người',
  calendar: 'Từng ngày', rest: 'nghỉ', quiet: 'vắng hơn', busy: 'bận hơn',
  busyHours: 'Giờ đông', walkRest: 'Đi và nghỉ', aWeek: 'tin nhắn một tuần',
  clock: 'Giờ giấc', night: 'đêm', atNight: 'từ 0:00 đến 6:00',
  walks: 'Đi liền lâu nhất', rests: 'Nghỉ lâu nhất', days: 'ngày', day: 'ngày', turns: 'Bước ngoặt', previous: 'Trước', next: 'Sau',
  months: 'Những gì đã làm', year: 'Cả năm', hours: 'Giờ', weekName: 'Tuần', who: 'Ai', code: 'Mã', features: 'Tính năng', lines: 'dòng đã thêm', added: 'tính năng đã thêm',
  outcomes: 'Các cuộc kết thúc ra sao', done: 'Xong', mostly: 'Gần xong', notDone: 'Chưa xong', talk: 'Chỉ trò chuyện',
  craft: 'Tay nghề', per_active_day: 'Thay đổi mỗi ngày', with_tests_pct: 'Có kiểm thử', fix_pct: 'Sửa lỗi', undo_pct: 'Gỡ lại',
  sides: 'Bốn mặt', closeCall: 'Sát vạch', told: 'Bạn kể', line: 'Vạch', companion: 'Bạn đồng hành', gift: 'Món quà', shadow: 'Bóng râm',
  you: 'Bạn, trên con đường này', then: 'Bảy thói quen', proof: 'Bằng chứng', lights: 'Khoảnh khắc sáng', stones: 'Chỗ khó', wasThen: 'trước', strengths: 'Điểm mạnh', shadows: 'Điểm yếu và lời khuyên', strength: 'Điểm mạnh', weakness: 'Điểm yếu', advice: 'Lời khuyên', weak: 'yếu', strong: 'mạnh', before: 'lúc đầu', now: 'nay', start: 'đầu', unlit: 'chưa sáng', of: 'trên', questions: 'Ba câu hỏi', ask: 'Trả lời mấy câu này để biết kiểu người',
  lesson: 'Bài học', lessons: 'Bài học', goals: 'Đích đến', today: 'Hôm nay', goal: 'Đích', carry: 'Mang theo', copy: 'Chép', copied: 'Đã chép', byHand: 'Bôi đen rồi tự chép',
}
export const UNITS = { clear: 'trên 100 tin nhắn', proof: 'trên 100 tin nhắn', understand: 'trên 100 tin nhắn', plan: 'trên 100 tin nhắn', wrong: 'trên 100 tin nhắn', control: 'lần dừng hay sửa trên 100 tin nhắn', focus: 'dự án một ngày' }

export const PAGE = {
  title: 'Một năm cùng AI', skip: 'Đến phần nội dung', brand: 'RotexAI, về mục Nhìn lại', trail: 'Các mục của câu chuyện',
  day: 'Xem cảnh ban ngày', night: 'Xem cảnh ban đêm', other: 'VI / EN: xem bản tiếng Anh', loading: 'Chưa có số liệu cho năm này. Hãy chạy journey.py trước.',
}

const WHAT = { 'an e-mail address': 'một địa chỉ thư', 'a web address': 'một địa chỉ web', 'a path or file name': 'một đường dẫn hay tên tệp', 'an IP address': 'một địa chỉ IP', HTML: 'mã HTML',
  'a login key': 'một khóa đăng nhập', 'a control or hidden character': 'một ký tự ẩn', 'a word with letters of two alphabets': 'một từ trộn hai bảng chữ cái', 'a phone or other long number': 'một số điện thoại hay dãy số dài', 'a project name': 'tên một dự án', 'your own name': 'tên của bạn' }
export const SHARE = {
  facts: { days_on: 'ngày trên đường', longest_walk: 'ngày đi liền', longest_rest: 'ngày nghỉ liền', chats: 'cuộc trò chuyện', messages: 'tin nhắn', talk_hours: 'giờ trò chuyện', features: 'tính năng thêm vào', commits: 'thay đổi đã lưu' },
  made: 'Làm cùng RotexAI', myYear: 'Một năm cùng AI', myRoad: 'Con đường cùng AI', drawFailed: 'Chưa vẽ được hình.',
  open: 'Chia sẻ', heading: 'Chuẩn bị chia sẻ', close: 'Đóng', back: 'Quay lại', next: 'Tiếp', others: 'Người khác sẽ thấy gì', private: 'Tin nhắn, tên dự án và khóa của bạn không bao giờ có trên đó.',
  stumbles: 'Cho người khác xem những lần vấp ngã?', yes: 'Có', no: 'Không',
  prepare: 'Chuẩn bị', cover: 'Bìa của bạn', coverPicture: 'Hình bìa của bạn', titleField: 'Tên bìa', pick: 'Chọn ba con số',
  checking: 'Đang xem lại câu chữ', moment: 'Chờ một chút.', silent: 'Chương trình xem trang không trả lời. Hãy chạy lại.', failed: () => 'Chưa làm được trang. Hãy nhờ AI của bạn kiểm tra.',
  named: { turns: 'Bước ngoặt', glimmers: 'Đốm sáng', stumbles: 'Vấp ngã', lessons: 'Bài học', goals: 'Đích đến', questions: 'Câu hỏi', carry: 'Câu để chép', strengths: 'Điểm mạnh', weaknesses: 'Điểm yếu', advice: 'Lời khuyên' },
  coverTitle: 'Tên bìa của bạn', headline: 'Dòng tựa', verdict: kind => `Nhìn lại, ${{ good: 'Tốt hơn', gap: 'Còn yếu', next: 'Bước tới' }[kind]}`,
  finding: tab => `Điều rút ra ở mục ${tab}`, month: i => MONTHS[i] || 'Một tháng', ownStory: 'Chuyện của bạn', ownSummary: 'Lời tóm của bạn', somePart: 'Một phần chuyện của bạn',
  hit: (name, what, isTitle) => `${name} ${what === 'words that are too long' ? 'dài quá' : what.startsWith('it repeats') ? 'lặp lại điều bạn không cho xem' : `có ${WHAT[what] || 'điều không nên chia sẻ'}`}. ${isTitle ? 'Hãy đổi tên bìa.' : 'Hãy nhờ AI của bạn sửa.'}`,
  nothing: 'Chưa làm gì cả', again: 'Thử lại', go: 'Tiếp tục', changeFirst: 'Nhờ AI của bạn sửa, rồi chuẩn bị lại.', left: n => `Còn ${num(n)} chỗ cần trả lời`,
  out: 'Bỏ ra', change: 'Sửa lại', keep: 'Giữ', keepRest: 'Giữ hết phần còn lại',
  stillTells: 'Chỗ này còn kể lần vấp ngã không?', names: 'Mấy tên này có riêng tư không?', namesHow: 'Nếu có tên riêng tư, hãy nhờ AI của bạn bỏ đi. Không có thì tiếp tục.',
  more: n => `Còn ${num(n)} phần nữa dùng chung một từ hay con số. Hãy xem trong bản xem trước.`,
  ready: 'Xong rồi', day: 'Ngày', night: 'Đêm', world: 'Cảnh', sharedPage: 'Trang chia sẻ', sizeCover: size => size === 'wide' ? 'Hình bìa ngang' : 'Hình bìa vuông',
  save: 'Lưu hình bìa', wide: 'Ngang', square: 'Vuông', zip: 'Lưu cả trang thành một tệp', notYet: 'Chưa có gì lên mạng.', done: 'Đóng lại',
}
