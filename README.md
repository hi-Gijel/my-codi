# 체형 타입 테스트: 설정과 배포

| 폴더 | 내용 |
|---|---|
| `web/` | 배포할 폴더. HTML, CSS, JavaScript와 사진만 있다 |
| `supabase/` | 데이터베이스에 한 번 실행할 SQL. 배포하지 않는다 |

## 1. Supabase 준비

1. [supabase.com](https://supabase.com/dashboard)에서 새 프로젝트를 만든다. 지역은 서울(Northeast Asia)을 고른다.
2. 왼쪽 메뉴의 **SQL Editor**를 열고 `supabase/1_schema.sql` 내용을 전부 붙여넣어 **Run**을 누른다. 삭제 명령이 있다는 경고가 나오면 그대로 실행한다. 접근 규칙을 다시 만드는 명령이고 데이터는 지우지 않는다.
3. 같은 방법으로 `supabase/2_seed.sql`을 실행한다. 코디 51벌과 팁이 들어간다.
4. 화면 위쪽 **Connect**에서 프로젝트 주소와 publishable 키를 복사해 `web/js/config.js`에 넣는다.

```js
const SUPABASE_URL = 'https://abcdefgh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_...';
```

`sb_secret_...`이나 `service_role` 키는 모든 데이터를 바꿀 수 있으므로 절대 넣지 않는다.

## 2. Vercel Drop으로 배포

1. [vercel.com/drop](https://vercel.com/drop)에 로그인하고 **`web` 폴더**를 끌어다 놓는다. 바깥 폴더째 올리지 않는다.
2. 프로젝트 이름을 정하고 **Deploy**를 누르면 주소가 나온다.
3. 주소가 바뀌면 `web/index.html`의 `og:url`, `og:image` 주소도 바꿔서 다시 배포한다. 지금 주소는 https://my-codi-ebon.vercel.app 이다.

**다시 배포할 때는 Vercel 대시보드의 해당 프로젝트 위에 `web` 폴더를 놓는다.** vercel.com/drop에 또 놓으면 새 프로젝트가 생겨 주소가 바뀐다.

## 3. 운영

- **글 고치기:** Supabase의 Table Editor에서 고치면 다시 배포하지 않아도 반영된다. 이미 방문했던 사람은 그다음 방문부터 새 내용을 본다.
- **코디나 스타일 숨기기:** `looks`, `styles`의 `is_active`를 끈다.
- **코디 사진 바꾸기:** `web/images/looks/`의 파일을 바꿔 다시 배포하거나, `looks.image`에 https 주소를 넣는다. 크기는 1170×1680이다. 아이템 사진은 `look_items.image`다.
- **지표 보기:** SQL Editor에서 실행한다.

```sql
select * from stats.summary;  -- 공유율, 입어보기 의향률 등
select * from stats.looks;    -- 코디별 반응
delete from stats.events;     -- 테스트 기록 지우기 (되돌릴 수 없음)
```

키, 설문 답변, 결과 타입, 고민 부위, 나이대, 가진 옷은 서버로 보내지 않고 사용자의 기기에만 저장한다.

## 4. 내 컴퓨터에서 열어보기

`web/index.html`을 바로 열어도 되지만 이미지 저장은 막힌다. 모두 확인하려면 터미널에서 실행한 뒤 http://localhost:3000 을 연다.

```sh
cd web && python3 -m http.server 3000
```
