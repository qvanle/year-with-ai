<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-vi-night.webp">
  <img src="docs/images/hero-vi-day.webp" width="100%" alt="Năm nay, bạn là ai khi làm với AI? Bốn người lữ hành trên đường, mỗi người trong thế giới của mình.">
</picture>

# year-with-ai

**Kỹ năng cho trợ lý AI của bạn: đọc lại các cuộc trò chuyện trên máy, rồi cho bạn thấy cả năm qua mình làm việc với AI ra sao.**

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-licence-vi-dark.svg"><img src="docs/images/badge-licence-vi-light.svg" height="24" alt="Giấy phép MIT"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-python-vi-dark.svg"><img src="docs/images/badge-python-vi-light.svg" height="24" alt="Python 3.9 trở lên"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-deps-vi-dark.svg"><img src="docs/images/badge-deps-vi-light.svg" height="24" alt="Không cần cài thư viện"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-local-vi-dark.svg"><img src="docs/images/badge-local-vi-light.svg" height="24" alt="Chạy trên máy bạn"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-langs-vi-dark.svg"><img src="docs/images/badge-langs-vi-light.svg" height="24" alt="Tiếng Anh và tiếng Việt"></picture>
<a href="https://github.com/qvanle/year-with-ai/actions/workflows/tests.yml"><img src="https://github.com/qvanle/year-with-ai/actions/workflows/tests.yml/badge.svg" height="24" alt="Tình trạng kiểm thử"></a>
</p>

<p>
<a href="https://year-with-ai.rotexai.com/">Trang web</a> ·
<a href="#bắt-đầu-nhanh">Bắt đầu nhanh</a> ·
<a href="#16-người-lữ-hành">Người lữ hành</a> ·
<a href="#riêng-tư">Riêng tư</a> ·
<a href="#hỏi-đáp">Hỏi đáp</a> ·
<a href="README.md">English</a>
</p>

<img src="docs/images/film-vi.webp" width="100%" alt="Trang của một người lữ hành tưởng tượng: đi xuống tab Nhìn lại, qua cổng, tới Đúc kết và tấm gương ở cuối đường">

</div>

## Bắt đầu nhanh

Gửi câu này cho AI của bạn:

> Cài giúp tôi bộ year-with-ai ở địa chỉ này: https://year-with-ai.rotexai.com

Hoặc lấy từ GitHub, hai nơi giống hệt nhau:

> Cài giúp tôi bộ year-with-ai ở địa chỉ này: https://github.com/qvanle/year-with-ai

Hoặc bạn tự cài. Máy cần có Python 3.9 trở lên và git. Trong các lệnh dưới đây, bạn có thể dùng `https://year-with-ai.rotexai.com` thay cho địa chỉ GitHub.

<details>
<summary>Claude Code</summary>

```bash
git clone https://github.com/qvanle/year-with-ai ~/.claude/skills/year-with-ai
```

</details>

<details>
<summary>Codex</summary>

```bash
git clone https://github.com/qvanle/year-with-ai ~/.agents/skills/year-with-ai
```

</details>

<details>
<summary>Công cụ khác</summary>

Tải về đâu cũng được, rồi nói với AI: *"Đọc ~/year-with-ai/SKILL.md và cho tôi xem một năm của tôi với AI."*

```bash
git clone https://github.com/qvanle/year-with-ai ~/year-with-ai
```

</details>

Cài xong, nói với AI: *"Dùng skill year-with-ai, cho tôi xem một năm của tôi với AI."*

Kỹ năng chạy với những công cụ AI cài trên máy bạn và lưu lịch sử ngay trên máy; trò chuyện trên trang web như claude.ai hay chatgpt.com thì không đọc được. Xem thêm trên trang web: [cách bắt đầu](https://year-with-ai.rotexai.com/#start), hoặc [bằng lệnh](https://year-with-ai.rotexai.com/#dev).

## Để làm gì

Một năm làm với AI để lại hàng nghìn tin nhắn, mà bạn vẫn không rõ mình làm việc thế nào. Kỹ năng này đọc lại giúp bạn. Nó chỉ ra việc bạn làm tốt, chỗ bạn cứ vấp đi vấp lại, và lần sau nên làm khác ra sao.

## Bạn nhận được gì

Một trang nằm ngay trên máy bạn, có bảy tab, có bản ngày và bản đêm. Hình dưới đây là của một người lữ hành tưởng tượng.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-recap-vi.webp" width="100%" alt="Mặt trời của năm, mỗi tia là một ngày"><br><b>Bạn làm lúc nào</b><br>Ngày, giờ và tuần trong năm, nhìn một cái là thấy.</td>
<td width="50%" valign="top"><img src="docs/images/cell-journey-vi.webp" width="100%" alt="Bảng giờ trong tuần, giờ nào làm nhiều thì chấm to"><br><b>Chuyện gì đã xảy ra</b><br>Con đường từ tuần đầu tiên đến tuần cuối cùng.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-glimmers-vi.webp" width="100%" alt="Một lúc đáng nhớ trong năm, kể từng bước"><br><b>Lúc làm tốt</b><br>Kể lại đúng như đã xảy ra, và cách làm lại lần nữa.</td>
<td width="50%" valign="top"><img src="docs/images/cell-stumbles-vi.webp" width="100%" alt="Một lỗi quay lại, kèm cái giá của nó"><br><b>Chỗ hay vấp</b><br>Những lỗi cứ quay lại, và cách nhận ra sớm.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-wisdom-vi.webp" width="100%" alt="Một bài học gồm chuyện đã xảy ra, vì sao và cách sửa"><br><b>Sửa thế nào</b><br>Bài học kèm câu chép được vào yêu cầu lần sau.</td>
<td width="50%" valign="top"><img src="docs/images/cell-character-vi.webp" width="100%" alt="Tấm gương soi ra người lữ hành của năm"><br><b>Bạn là ai</b><br>Một trong 16 người lữ hành, đợi sẵn trong tấm gương cuối đường.</td>
</tr>
</table>

## 16 người lữ hành

Cách bạn làm việc sẽ chỉ ra một người trong số này. Bấm vào để đọc truyện của họ.

<p align="center"><b>Hội Ngắm Trời</b> · tính đường trước và hay hỏi vì sao<br>
<a href="https://year-with-ai.rotexai.com/mcwr/"><img src="docs/images/card-mcwr-vi.svg" width="23%" alt="Người Giữ Chuyện Xưa"></a>
<a href="https://year-with-ai.rotexai.com/mcwb/"><img src="docs/images/card-mcwb-vi.svg" width="23%" alt="Người Vẽ Núi Sông"></a>
<a href="https://year-with-ai.rotexai.com/mfwr/"><img src="docs/images/card-mfwr-vi.svg" width="23%" alt="Người Đọc Sao"></a>
<a href="https://year-with-ai.rotexai.com/mfwb/"><img src="docs/images/card-mfwb-vi.svg" width="23%" alt="Người Thắp Hải Đăng"></a>
</p>

<p align="center"><b>Hội Đắp Đường</b> · tính đường trước, rồi làm cho đến cùng<br>
<a href="https://year-with-ai.rotexai.com/mchr/"><img src="docs/images/card-mchr-vi.svg" width="23%" alt="Người Vững Bước"></a>
<a href="https://year-with-ai.rotexai.com/mchb/"><img src="docs/images/card-mchb-vi.svg" width="23%" alt="Người Giữ Chìa Khóa"></a>
<a href="https://year-with-ai.rotexai.com/mfhr/"><img src="docs/images/card-mfhr-vi.svg" width="23%" alt="Người Bắc Cầu"></a>
<a href="https://year-with-ai.rotexai.com/mfhb/"><img src="docs/images/card-mfhb-vi.svg" width="23%" alt="Người Gọi Đoàn Xe"></a>
</p>

<p align="center"><b>Hội Rong Chơi</b> · bắt tay làm ngay và hay hỏi vì sao<br>
<a href="https://year-with-ai.rotexai.com/pcwr/"><img src="docs/images/card-pcwr-vi.svg" width="23%" alt="Người Gõ Cửa Đá"></a>
<a href="https://year-with-ai.rotexai.com/pcwb/"><img src="docs/images/card-pcwb-vi.svg" width="23%" alt="Người Hái Lá"></a>
<a href="https://year-with-ai.rotexai.com/pfwr/"><img src="docs/images/card-pfwr-vi.svg" width="23%" alt="Người Lặn Hồ Sâu"></a>
<a href="https://year-with-ai.rotexai.com/pfwb/"><img src="docs/images/card-pfwb-vi.svg" width="23%" alt="Người Đuổi Mây"></a>
</p>

<p align="center"><b>Hội Phi Ngựa</b> · bắt tay làm ngay, rồi làm cho đến cùng<br>
<a href="https://year-with-ai.rotexai.com/pchr/"><img src="docs/images/card-pchr-vi.svg" width="23%" alt="Người Mở Đường"></a>
<a href="https://year-with-ai.rotexai.com/pchb/"><img src="docs/images/card-pchb-vi.svg" width="23%" alt="Người Nhóm Lửa"></a>
<a href="https://year-with-ai.rotexai.com/pfhr/"><img src="docs/images/card-pfhr-vi.svg" width="23%" alt="Người Thả Buồm"></a>
<a href="https://year-with-ai.rotexai.com/pfhb/"><img src="docs/images/card-pfhb-vi.svg" width="23%" alt="Người Cưỡi Bão"></a>
</p>

<p align="center"><a href="https://year-with-ai.rotexai.com/first/"><img src="docs/images/card-first-vi.svg" width="23%" alt="Bước Chân Đầu"></a><br>
Dành cho người đi chưa đủ 14 ngày.</p>

## Nó làm thế nào

<p align="center">
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/how-vi-dark-narrow.svg">
  <source media="(max-width: 600px)" srcset="docs/images/how-vi-light-narrow.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-vi-dark.svg">
  <img src="docs/images/how-vi-light.svg" width="100%" alt="Bốn bước trên máy bạn: lịch sử, chương trình đếm, AI của bạn chấm mẫu và viết câu chuyện, trang mở ra. Chỉ một mũi tên đi ra khỏi máy: công ty làm ra AI của bạn thấy phần mà AI đọc. Việc đăng trang, nói ở dưới, chỉ xảy ra khi bạn bấm nút đăng.">
</picture>
</p>

Trên trang có nút **Chia sẻ**. Bạn chọn người khác được thấy gì, đọc lại các câu và xem trước. Sau đó nút **Đăng lên RotexAI** đưa trang lên mạng, vào tài khoản RotexAI của chính bạn.

Trang có nhạc nền khe khẽ trên tiếng của nơi đó (gió, chim, dế, nước) cùng vài tiếng động ngắn và nhẹ, tất cả tạo ngay trong trình duyệt. Trang im lặng cho tới khi bạn bấm nút loa cạnh mặt trời, mặt trăng; nếu bạn để tiếng bật, lần sau tiếng trở lại từ cú nhấp hoặc phím bấm đầu tiên.

## Đưa lên mạng cùng RotexAI

Đăng hay không là tùy bạn. Không đăng thì kỹ năng vẫn chạy đầy đủ, và muốn đăng cũng không cần kết nối AI của bạn với RotexAI.

1. Bấm **Chia sẻ**, rồi **Đăng lên RotexAI**.
2. Một thẻ RotexAI mở ra. Đăng nhập, hoặc lập tài khoản miễn phí, rồi cho phép "Year with AI on this computer".
3. Quay lại trang của bạn, bạn thấy từng bước. Câu RotexAI hỏi được hiện nguyên văn bằng tiếng Anh, bạn trả lời Có hoặc Không.
4. Trước khi gửi bất cứ gì, bạn thấy nó được gửi vào tài khoản nào. Trang mới chưa mở cho người ngoài dự án của nó, và trang cho bạn biết ai đọc được khi RotexAI nói. Muốn ai đăng nhập cũng đọc được, hãy bấm **Mở RotexAI** và tự chọn ở đó. Rồi sao chép đường dẫn.

Đăng lần nữa sẽ cập nhật đúng trang đó, đường dẫn giữ nguyên.

## Riêng tư

Trang và mọi tệp đều được tạo và giữ trên máy của bạn. Công cụ AI của chính bạn đọc một phần các cuộc trò chuyện cũ để viết câu chuyện, nên phần ấy được gửi đến công ty làm ra AI đó, giống như lúc bạn viết chúng. Chỉ khi bạn bấm **Đăng lên RotexAI**, trang đã làm xong và bìa của nó (tên bìa, ba con số và hình) mới được gửi vào tài khoản RotexAI của chính bạn. Trò chuyện và tệp riêng của bạn không bao giờ được gửi tới đó, và trang đã đăng không chứa tin nhắn, tên dự án hay khóa đăng nhập.

| Thứ gì | Đi đâu |
| --- | --- |
| Lịch sử, các con số, điểm chấm, câu chuyện và trang | Nằm lại trên máy bạn |
| Trang đã làm xong và bìa của nó | Vào tài khoản RotexAI của chính bạn, chỉ khi bạn bấm **Đăng lên RotexAI** |
| Phần trò chuyện cũ mà AI của bạn đọc | Đến công ty làm ra AI đó, như lúc bạn viết |
| Tin nhắn, tên dự án, tên khách hàng, khóa, đường dẫn, lời cảnh báo riêng | Không bao giờ có trong bản chia sẻ |

## Dùng được với

| Công cụ | Tình trạng |
| --- | --- |
| Claude Code, kể cả khi chạy trong ứng dụng như Orca | Đã thử |
| Codex | Đã thử với vài cuộc trò chuyện ngắn |
| Antigravity CLI | Đã thử với vài cuộc trò chuyện |
| Goose | Đã thử với vài cuộc trò chuyện rất ngắn |
| Gemini CLI, Qwen Code, bản ghi agent của Cursor, Copilot CLI, Pi | Đang thử nghiệm |
| OpenCode, trò chuyện trong ứng dụng Cursor, Windsurf, Cline, Roo, Kilo, Aider | Tìm thấy, chưa đọc được |
| Công cụ khác trên máy bạn | Qua định dạng nhập |

Công cụ nào đọc được gì, thiếu gì (tiếng Anh): [`references/tools.md`](references/tools.md).

## Hỏi đáp

<details>
<summary>Mất bao lâu?</summary>

Bản nhanh cho bạn trang đầu tiên sau vài phút. Bản đầy đủ chấm hết tin nhắn và cuộc trò chuyện nên lâu hơn.

</details>

<details>
<summary>Có tốn tiền không?</summary>

Kỹ năng miễn phí, giấy phép MIT. Việc đọc và viết do công cụ AI của bạn làm, nên tính vào mức dùng thường ngày của công cụ đó. Bản đầy đủ tốn hơn.

</details>

<details>
<summary>Có đọc được claude.ai hay chatgpt.com không?</summary>

Không. Chỉ đọc được công cụ chạy trên máy bạn và lưu lịch sử ngay trên máy.

</details>

<details>
<summary>Đây có phải trắc nghiệm tính cách không?</summary>

Không. Nó đọc thói quen trong cách bạn làm việc, không chấm bạn giỏi hay dở, cũng không tính bạn tiết kiệm được bao nhiêu thời gian. Đây là phiên bản đầu tiên, ranh giới giữa các kiểu người có thể được chỉnh lại một lần.

</details>

<details>
<summary>Muốn xóa sạch thì làm sao?</summary>

Nếu bạn đã bật chạy định kỳ, chạy `scripts/install_monthly.sh --remove` trước. Sau đó xóa thư mục `~/.year-with-ai/` (hoặc thư mục đặt trong `YEAR_WITH_AI_DATA`) và thư mục của kỹ năng. Trang đã đăng vẫn nằm trong tài khoản RotexAI của bạn cho đến khi bạn xóa ở đó.

</details>

<details>
<summary>Chia sẻ mà bỏ phần vấp ngã được không?</summary>

Được. Lúc bấm Chia sẻ, bạn được hỏi trước. Chọn không, thì phần vấp ngã, điểm yếu của riêng bạn và những gì lấy từ đó đều được bỏ ra. Bạn cũng có thể bỏ từng lần vấp.

</details>

<details>
<summary>Cần AI nào?</summary>

AI chạy trên máy bạn và lưu lịch sử ngay trên máy. Xem bảng ở trên.

</details>

## Sắp làm

- [x] Đăng chuyến đi của bạn cùng RotexAI và mở cho người đã đăng nhập xem
- [ ] Đọc được thêm công cụ
- [ ] Đặt hai năm cạnh nhau, từ 2027

## Góp một tay

Rất mong bạn sửa lỗi hay thêm công cụ mới. [CONTRIBUTING.md](CONTRIBUTING.md) (tiếng Anh) chỉ cách chạy kiểm thử, thêm công cụ hay thêm ngôn ngữ. Đừng bao giờ đưa trò chuyện thật vào kiểm thử hay vào issue. Thấy chỗ rò rỉ dữ liệu thì báo riêng theo [SECURITY.md](SECURITY.md).

Nếu trang giúp bạn hiểu thêm một năm của mình, một ngôi sao sẽ giúp người khác tìm thấy nó.

<div align="center">

<img src="docs/images/foot.webp" width="100%" alt="Con đường thắp đèn trong rừng đêm, người lữ hành đang đi trên đó">

Do <a href="https://rotexai.com">RotexAI</a> làm · <a href="LICENSE">Giấy phép MIT</a>

</div>
