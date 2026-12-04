> **Không phải lập trình viên?** Đọc [hướng dẫn bằng ngôn ngữ đơn giản](https://claude.ai/artifact/Uoah9d66hwGAi5feUGg1sK) (tiếng Anh và tiếng Việt): Clauderon làm gì, hoạt động ra sao và mỗi bản phát hành có gì mới. README này là bản kỹ thuật.

<div align="center">

# Clauderon

**Biến GitHub issue thành pull request sẵn sàng để review.**
Chọn issue, cho từng issue chạy qua một Flow tùy chỉnh gồm các bước Claude Code, lệnh shell và bước cần người, ngay trên máy của bạn, rồi review kết quả.

[![CI](https://github.com/toinguyen-agilityio/clauderon/actions/workflows/ci.yml/badge.svg?branch=staging)](https://github.com/toinguyen-agilityio/clauderon/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-10-F69220?logo=pnpm&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-ESM-3178C6?logo=typescript&logoColor=white)

[English](README.md) · **Tiếng Việt**

[Tổng quan](#tổng-quan) · [Cách hoạt động](#cách-hoạt-động) · [Kiến trúc](#kiến-trúc) · [Bắt đầu nhanh](#bắt-đầu-nhanh) · [Cấu hình](#biến-môi-trường) · [Tài liệu](#tài-liệu) · [Changelog](CHANGELOG.md)

</div>

---

> [!NOTE]
> Đây là bản dịch của [README.md](README.md). Khi hai bản khác nhau, bản tiếng Anh là bản chuẩn. Các thuật ngữ miền (Member, Machine, Agent, Flow, Node, Run, Ticket…) được giữ nguyên tiếng Anh vì chúng là tên dùng trong code và giao diện.

## Tổng quan

Clauderon là một web app dùng chung cho một nhóm. Các Member chọn GitHub issue (**Ticket**), chạy một **Flow** trên chúng, và quay lại nhận pull request. Flow là một đồ thị có kiểu gồm các bước: bước agent Claude Code, lệnh shell, và bước cần người, dừng lại để một người duyệt kế hoạch hoặc trả lời câu hỏi.

Mỗi **Run** chạy trên **máy của chính Starter** (**Machine** đã pair của họ), dưới tài khoản Claude Code và `gh` mà Member đó đã đăng nhập sẵn. Pull request được mở dưới tên GitHub của Starter, còn bản thân app chỉ đọc từ GitHub.

| Không có Clauderon | Có Clauderon |
| --- | --- |
| Mỗi lập trình viên tự điều khiển Claude Code, từng issue một | Chọn nhiều Ticket, bấm **Start**, quay lại nhận pull request |
| Mỗi người prompt một kiểu nên kết quả không đồng đều | Mọi Ticket cùng loại đi qua cùng một Flow |
| Không ai khác thấy agent đã làm gì và vì sao | Log trực tiếp, duyệt, thử lại, số token và audit log, cả nhóm đều xem được |

> [!NOTE]
> Các thuật ngữ in **đậm** (Member, Machine, Agent, Flow, Node, Run…) có nghĩa chính xác được định nghĩa trong bảng thuật ngữ [CONTEXT.md](CONTEXT.md).

## Tính năng chính

Đã có hiện nay:

- **Machine và Pairing**: mỗi Member cài Agent bằng một lệnh, duyệt một mã pairing ngắn hạn trong web app, và máy của họ kết nối ra ngoài tới Gateway (không mở cổng vào). **Doctor** kiểm tra công cụ, đăng nhập, Pairing, Gateway, service và ổ đĩa, rồi báo lên trang Machine. Agent tự cập nhật từ web app.
- **Project và Ticket**: bật các GitHub repository kèm base branch, rồi kéo các issue đang mở về bằng nút **Sync**.
- **Trình chỉnh sửa Flow**: dựng Flow trên canvas từ **Node library** dùng chung. Cạnh nối được kiểm tra kiểu theo Output Type (`issue`, `plan`, `branch`, `test-result`, `pull-request`, `summary`, `screenshot`) và chu trình bị từ chối. Có sẵn Node và Flow mẫu; Flow có thể clone, xuất ra file và nhập lại.
- **Các loại Node**: Ticket (điểm vào), Agent (Claude Code), Command (bash), và hai Human Node: **Approve** (duyệt, hoặc từ chối kèm phản hồi) và **Grill** (Claude hỏi từng nhóm câu hỏi để Member trả lời trong một form).
- **Tiếp tục session**: một Agent hoặc Grill Node có thể tiếp tục Claude session của một Node trước đó ("Continue session of" trong bảng Node), nên nó bắt đầu với những gì Node kia đã đọc và quyết định thay vì khám phá repository lại từ đầu ([ADR 0015](docs/adr/0015-an-agent-node-can-continue-an-earlier-nodes-session.md)).
- **Run**: mỗi Ticket một Run, trong git worktree và branch riêng. Chạy theo lô, hàng đợi theo từng Machine với số **Slot** do Member đặt, **Retry** từ bất kỳ Node nào, **Cancel**, và Run **Interrupted** khi Machine mất kết nối 30 giây.
- **Con người trong vòng lặp**: hộp **Needs you** liệt kê mọi Run đang chờ một người; Member nào cũng có thể trả lời hoặc hủy bất kỳ Run nào.
- **Quan sát**: log trực tiếp đã che thông tin bí mật được stream tới trình duyệt, số token mỗi Run, danh sách Run có bộ lọc, trang Pull requests và audit log ghi lại mọi thao tác của Member.
- **Truy cập**: đăng nhập Google, giới hạn bằng danh sách email cho phép do Operator quản lý trên trang Members.

## Cách hoạt động

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-it-works-dark.png">
  <img alt="Cách hoạt động: một Ticket khởi chạy Flow; Run engine của Gateway chạy từng Node trên Machine của Starter (Agent Node với claude -p, Command Node với bash) hoặc chờ ở Human Node trong web app; Run push một branch và mở pull request dưới tên Starter" src="docs/images/how-it-works-light.png">
</picture>

1. **Pair một Machine.** Cài Agent và duyệt mã pairing của nó. Đăng nhập Claude Code và `gh` trên máy đó một lần.
2. **Bật một Project.** Chọn một GitHub repository và base branch, rồi **Sync** các issue đang mở thành Ticket.
3. **Chọn một Flow.** Clone một Flow mẫu (ví dụ *Plan and deliver*) và chỉnh trên canvas.
4. **Khởi chạy Run.** Chọn các Ticket; mỗi Ticket thành một Run xếp hàng trên Machine của bạn. Gateway chạy các Node của Flow lần lượt theo thứ tự topo, tất cả trong worktree của Run.
5. **Theo dõi và tham gia.** Duyệt kế hoạch, trả lời câu hỏi Grill hoặc thử lại Node lỗi từ **Needs you** và trang Run.
6. **Review.** Run push branch và mở pull request bằng tài khoản `gh` của chính bạn.

Một Node lỗi hoặc bị từ chối sẽ làm Run thất bại; không có vòng lặp tự động. Member chọn Node để thử lại, và Node đó được biết phản hồi từ chối cùng lý do lần trước thất bại ([ADR 0002](docs/adr/0002-flows-are-typed-dags-run-sequentially.md)).

## Kiến trúc

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img alt="Kiến trúc: trình duyệt kết nối web app qua HTTPS và Gateway qua WSS; web app và Gateway dùng chung Postgres; trên Machine của mỗi Member, Agent kết nối ra Gateway và chạy Claude Code, gh và git để push và mở pull request trên GitHub; web app đọc GitHub bằng token chỉ đọc" src="docs/images/architecture-light.png">
</picture>

<sub>Sơ đồ được vẽ bằng skill <code>/visual</code> từ <a href="docs/images/readme-diagrams.json">docs/images/readme-diagrams.json</a>; sửa file đó rồi render lại để cập nhật.</sub>

| Thành phần | Vai trò |
| --- | --- |
| **Web** (`apps/web`) | Giao diện Next.js và API thông thường, đăng nhập Google. Phục vụ trình cài và bundle của Agent tại `/agent/*`. Mọi thứ cần kết nối lâu dài đều giao cho Gateway. |
| **Gateway** (`apps/gateway`) | Dịch vụ Node luôn chạy. Giữ một WebSocket cho mỗi Machine đã pair, phục vụ Pairing và socket trình duyệt, theo dõi heartbeat, và chạy **Run engine**. Giao tiếp với web app qua các dòng lệnh trong Postgres. |
| **Agent** (`apps/host-agent`) | Chạy trên Machine của mỗi Member dưới dạng user service. Kết nối ra Gateway và chạy Node như các tiến trình cục bộ trong bash (Git Bash trên Windows), mỗi Run trong một worktree dưới `~/.clauderon`. |
| **Postgres** | Một database dùng chung cho web và Gateway. Không chứa thông tin bí mật. |

Các nguyên tắc thiết kế nên biết trước:

- **App không bao giờ ghi lên GitHub.** Mọi lần push và pull request đều diễn ra trên Machine của Starter, dưới tài khoản `gh` của họ ([ADR 0001](docs/adr/0001-pods-push-with-their-own-git-login.md)).
- **Run chạy trên máy của chính Member, không có container hay sandbox**, dưới tài khoản Claude Code của họ ([ADR 0006](docs/adr/0006-each-member-runs-on-their-own-machine.md)).
- **Agent được đóng gói thành một bundle esbuild kèm Node 22 riêng** và tự cập nhật lên bundle mà web app phục vụ ([ADR 0007](docs/adr/0007-the-agent-ships-as-one-bundle-with-its-own-node.md)).
- **Web và Gateway được deploy và khởi động lại riêng rẽ**, nên thay đổi protocol và schema phải tương thích với cả hai.

## Ảnh chụp và demo

Repository chưa có ảnh chụp màn hình. Để bấm thử qua các màn hình, mở UI prototype trong trình duyệt: [docs/prototype/clauderon-prototype.html](docs/prototype/clauderon-prototype.html). Nó chạy trên dữ liệu giả lập và có từ trước khi chuyển từ Pod sang Machine, nên một số màn hình khác với app.

## Công nghệ

| Lĩnh vực | Công nghệ |
| --- | --- |
| Ngôn ngữ | TypeScript (ESM) trên Node.js ≥ 22 |
| Monorepo | pnpm 10 workspaces, Turborepo |
| Web | Next.js 16, React 19, Auth.js (`next-auth` v5 beta) với Google |
| Gateway và Agent | Node.js, WebSocket `ws`; Agent đóng gói bằng esbuild |
| Dữ liệu | PostgreSQL 16, Drizzle ORM và migration Drizzle Kit |
| Hợp đồng | zod schema trong `packages/protocol` |
| Kiểm thử | Vitest trên Postgres thật (không mock database) |
| Công cụ | ESLint, `tsx` |
| Triển khai | Render Blueprint (`render.yaml`) cho production; Docker Compose với Cloudflare Tunnel (`cloudflared`) để tự host |
| Trên mỗi Machine | Claude Code CLI, GitHub CLI (`gh`), git, bash / Git Bash |

## Cấu trúc dự án

```text
.
├── apps/
│   ├── web/          Giao diện và API Next.js; phục vụ /agent/install.sh, install.ps1, agent.mjs
│   ├── gateway/      Dịch vụ luôn chạy: kết nối Machine, Pairing, socket trình duyệt, Run engine
│   └── host-agent/   Agent: pair, run, doctor, install-service (build ra dist/agent.mjs)
├── packages/
│   ├── core/         Logic miền thuần: kiểm tra Flow, trạng thái Run, Ticket Status, giới hạn, che bí mật
│   ├── db/           Drizzle schema, migration, các module truy vấn, seed Flow mẫu
│   ├── protocol/     zod schema cho message giữa Gateway, Agent và trình duyệt
│   ├── features/     Sinh docs/features.json từ features.map.json
│   └── testing/      Fixture và fake dùng chung cho test
├── deploy/           Stack Compose production, Dockerfile, script deploy và backup
├── docs/             Yêu cầu, spec từng milestone, ADR, kế hoạch, prototype
├── docker-compose.yml  Postgres cục bộ chỉ dùng cho phát triển và test
├── CONTEXT.md        Bảng thuật ngữ miền
└── DESIGN.md         Ghi chú thiết kế UI
```

Các package nội bộ export mã nguồn TypeScript (`./src/index.ts`) và không có bước build. Thành phần, luồng dữ liệu và tích hợp được mô tả trong [docs/architecture.md](docs/architecture.md); endpoint trong [docs/api.md](docs/api.md); bảng và migration trong [docs/database.md](docs/database.md).

## Yêu cầu trước

**Để phát triển app**

- Node.js 22 trở lên và pnpm 10 (`corepack enable` chọn đúng phiên bản ghim trong `package.json`)
- Docker, cho Postgres cục bộ
- Một Google OAuth client (loại *Web application*) để đăng nhập
- Tùy chọn: một GitHub token fine-grained **chỉ đọc** cho các repository bạn muốn sync

**Để pair Machine và chạy Run thật**

- git và GitHub CLI (`gh`), đã đăng nhập
- Claude Code (`claude`), đăng nhập bằng tài khoản của chính Member
- Trên Windows: Git for Windows (để có Git Bash)

## Bắt đầu nhanh

Các bước này chạy toàn bộ app trên máy và pair máy của bạn thành một Machine.

**1. Cài dependency**

```bash
git clone https://github.com/toinguyen-agilityio/clauderon.git
```

```bash
cd clauderon && corepack enable && pnpm install
```

**2. Cấu hình môi trường**

```bash
cp .env.example .env
```

Điền ít nhất `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` và `OPERATOR_EMAILS` (email Google của bạn, để đăng nhập và quản lý danh sách cho phép). Tạo session secret bằng:

```bash
openssl rand -base64 32
```

Trong Google OAuth client, thêm redirect URI `http://localhost:3000/api/auth/callback/google`. Để đọc issue thật, đăng nhập với quyền Operator và lưu một GitHub token chỉ đọc trên trang Projects.

**3. Khởi động Postgres và chuẩn bị database**

```bash
pnpm db:up
```

Các script database đọc `DATABASE_URL` từ shell, không từ `.env`, nên cần nạp trước. `db:seed` chạy migration và seed các Node và Flow mẫu (`db:migrate` chỉ chạy migration):

```bash
set -a && . ./.env && set +a && pnpm db:seed
```

**4. Chạy web app và Gateway**

```bash
pnpm dev
```

Web app ở <http://localhost:3000> và Gateway ở `ws://localhost:4000`. Cả hai tự đọc file `.env` ở thư mục gốc.

**5. Pair máy này và chạy Agent**

Trong một terminal thứ hai:

```bash
pnpm --filter @clauderon/host-agent pair http://localhost:3000
```

Duyệt mã trên trang được mở ra. Sau đó Agent chạy trong terminal đó. Kiểm tra Machine bằng Doctor trên trang của nó, hoặc chạy `pnpm --filter @clauderon/host-agent start doctor`.

**6. Dùng thử**

Bật một Project, **Sync** các Ticket, clone một Flow mẫu, và thử Flow trong trình chỉnh sửa bằng **Test run** trước: nó đi qua từng Node ngay trong trình duyệt và không bao giờ gọi Claude hay GitHub.

> [!TIP]
> Test chỉ cần Postgres ở bước 3. Mỗi file test tự tạo và xóa database riêng: `pnpm test`. Chi tiết hơn trong [hướng dẫn cài đặt](docs/installation.md); nếu có gì không chạy, xem [khắc phục sự cố](docs/troubleshooting.md).

## Biến môi trường

Thông tin bí mật chỉ nằm trong biến môi trường, không bao giờ trong database. Khi phát triển cục bộ, app đọc file `.env` ở thư mục gốc (mẫu: [.env.example](.env.example)); production trên Render lấy giá trị từ [render.yaml](render.yaml) và Render dashboard. Tối thiểu để chạy cục bộ là `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `AUTH_URL`, `OPERATOR_EMAILS` và `GATEWAY_URL`.

Mọi biến của web app, Gateway, stack tự host và Agent, kèm giá trị mặc định và ví dụ: [docs/environment-variables.md](docs/environment-variables.md).

## Lệnh phát triển

| Lệnh | Tác dụng |
| --- | --- |
| `pnpm dev` | Web (Next.js) và Gateway ở chế độ watch |
| `pnpm build` | Build web app và bundle Agent |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | Kiểm tra trong mọi package (test cần Postgres) |
| `pnpm db:up` · `pnpm db:migrate` · `pnpm db:seed` | Postgres cục bộ, migration, dữ liệu mẫu |

Danh sách đầy đủ, gồm cả lệnh theo package và chạy một test, có trong [docs/installation.md](docs/installation.md#build-check-and-test).

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [docs/installation.md](docs/installation.md) | Yêu cầu trước, cài đặt cục bộ, pair Machine, lệnh build, test và chạy |
| [docs/environment-variables.md](docs/environment-variables.md) | Mọi biến môi trường, kèm giá trị mặc định và ví dụ |
| [docs/architecture.md](docs/architecture.md) | Thành phần, cấu trúc thư mục, luồng dữ liệu và tích hợp |
| [docs/api.md](docs/api.md) | Endpoint HTTP và kênh WebSocket của web app và Gateway |
| [docs/database.md](docs/database.md) | Bảng, quan hệ, migration, backup và rollback |
| [docs/deployment.md](docs/deployment.md) | Phát hành, deploy, kiểm tra và rollback production |
| [docs/troubleshooting.md](docs/troubleshooting.md) | Các lỗi cài đặt và vận hành thường gặp và cách sửa |
| [CHANGELOG.md](CHANGELOG.md) | Thay đổi theo từng bản phát hành |
| [CONTEXT.md](CONTEXT.md) | Bảng thuật ngữ miền: từ ngữ dùng trong code, UI và trao đổi |
| [docs/requirements/v1-requirements.md](docs/requirements/v1-requirements.md) | Phạm vi v1, yêu cầu chức năng và phi chức năng, nhật ký quyết định |
| [docs/specs/](docs/specs/README.md) | Mỗi milestone (M0–M4) một spec: hợp đồng, hành vi, test chấp nhận, các lát cắt |
| [docs/adr/](docs/adr/) | Các bản ghi quyết định kiến trúc (ADR) |
| [deploy/README.md](deploy/README.md) | Thiết lập nền tảng cho Render và stack tự host, backup, xoay vòng secret |
| [Hướng dẫn ngôn ngữ đơn giản](https://claude.ai/artifact/Uoah9d66hwGAi5feUGg1sK) | Landing page cho người đọc không chuyên: tính năng, cách hoạt động, an toàn, thay đổi trong từng bản phát hành (EN/VI). Nguồn: [docs/landing-page.html](docs/landing-page.html) |
| [docs/README.md](docs/README.md) · [docs/overview.md](docs/overview.md) | Mục lục tài liệu và tóm tắt sản phẩm một trang |
| [docs/roadmap/v1-seven-day-plan.md](docs/roadmap/v1-seven-day-plan.md) | Kế hoạch giao v1 theo milestone |
| [docs/agents/](docs/agents/) | Cách coding agent dùng repo này: issue tracker, nhãn phân loại, tài liệu miền |
| [DESIGN.md](DESIGN.md) | Ghi chú thiết kế UI |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Quy ước branch, commit, pull request và phát hành |
| [CLAUDE.md](CLAUDE.md) | Hướng dẫn cho Claude Code khi làm việc trong repository này |

<details>
<summary><strong>Các bản ghi quyết định kiến trúc</strong></summary>

| ADR | Quyết định | Trạng thái |
| --- | --- | --- |
| [0001](docs/adr/0001-pods-push-with-their-own-git-login.md) | Mọi thao tác ghi lên GitHub chạy dưới tài khoản `gh` của chính Starter | Accepted (viết cho Pod; áp dụng cho Machine) |
| [0002](docs/adr/0002-flows-are-typed-dags-run-sequentially.md) | Flow là DAG có kiểu, không chu trình, chạy từng Node một | Accepted |
| [0003](docs/adr/0003-pods-are-member-containers-on-one-pod-host.md) | Pod là container Docker riêng cho mỗi Member trên một Pod Host | Superseded bởi 0006 |
| [0004](docs/adr/0004-web-app-on-vercel-with-an-always-on-gateway.md) | Web app cộng một Gateway luôn chạy | Phần hosting superseded bởi 0005; việc tách đôi vẫn giữ |
| [0005](docs/adr/0005-self-host-the-app-on-the-pod-host.md) | Tự host stack bằng Docker Compose sau Tailscale | Accepted; một phần superseded bởi 0006 |
| [0006](docs/adr/0006-each-member-runs-on-their-own-machine.md) | Mỗi Member chạy trên Machine đã pair của mình | Accepted |
| [0007](docs/adr/0007-the-agent-ships-as-one-bundle-with-its-own-node.md) | Agent được phát hành thành một bundle kèm Node riêng và một Doctor | Accepted |

</details>

> [!NOTE]
> Requirements, spec và overview được viết cho thiết kế Pod trước đây (mỗi Member một container Docker trên Pod Host dùng chung). Chỗ nào nhắc tới Pod, Pod Host hay web terminal thì ADR 0006, 0007 và code được ưu tiên.

## Lưu ý bảo mật

Clauderon chạy một AI agent với quyền rộng trên máy của mọi người. Đọc [ADR 0006](docs/adr/0006-each-member-runs-on-their-own-machine.md) trước khi dùng với repository thật.

- **Không có sandbox.** Agent Node chạy `claude` với `--dangerously-skip-permissions` và Command Node chạy bash, cả hai với toàn bộ quyền người dùng của Member. Mỗi Run làm việc trong worktree riêng dưới `~/.clauderon`, không bao giờ trong checkout của Member, nhưng không có gì ngăn một Node vươn ra ngoài.
- **Một phiên Google là một remote shell.** Ai nắm phiên đăng nhập của một Member đều có thể khởi chạy Run trên Machine của Member đó, và ai sửa được Flow là chạy được code trên Machine của mọi Member khởi chạy Flow đó.
- **Prompt injection.** Một issue độc hại có thể dắt agent đi sai hướng. Đăng nhập `gh` bằng token fine-grained chỉ giới hạn ở các repository của Project để thu hẹp phạm vi ảnh hưởng.
- **Thông tin đăng nhập ở lại với Member.** App không bao giờ đọc, lưu hay chuyển tiếp token Claude hoặc OAuth; Agent chỉ kiểm tra trạng thái đăng nhập. Token của Machine chỉ được lưu dưới dạng hash SHA-256.
- **Quyền GitHub chỉ đọc.** App giữ một token chỉ đọc; mọi thao tác ghi lên GitHub diễn ra trên Machine của Starter.
- **Bí mật chỉ nằm trong biến môi trường.** Không có bí mật trong database, và các mẫu token đã biết được che trước khi bất kỳ dòng log nào được lưu hay stream.
- **Mạng.** App nằm trên internet (trên Render, hoặc qua Cloudflare Tunnel khi tự host), nên đăng nhập Google và danh sách cho phép là lớp chặn duy nhất. Machine không mở cổng vào nào, và Postgres chỉ được truy cập từ các dịch vụ của app.

## Đóng góp

Quy ước branch, commit, nội dung pull request và phát hành được mô tả trong [CONTRIBUTING.md](CONTRIBUTING.md). Pull request được mở vào `staging`.
