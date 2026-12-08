# LStack (LifeMashStack)

<mark>**LStack은 Lauren Tan의 pstack을 Codex와 Antigravity에서 사용하도록 수정한 LifeMash 플러그인입니다.**</mark> 원본 플레이북을 유지하면서 각 도구의 도구 스키마, 훅, 모델 설정을 연결합니다. 원본 설명은 [pstack README](pstack/README.md)에 있습니다.

## 설치

### Codex

```bash
codex plugin marketplace add LifeMash-app/LStack
codex plugin add pstack@lifemash
```

설치 후 새 Codex 대화에서 스킬을 직접 호출합니다. 원본 스킬 참조를 유지하기 위해 플러그인 식별자는 `pstack`, 표시 이름은 LStack을 사용합니다.

```text
$pstack:poteto-mode 이 작업의 관련 코드와 호출 순서를 조사해줘. 파일은 수정하지 마.
```

동일한 이름의 기존 스킬이 있으면 스킬 선택 목록에서 LStack의 항목을 선택합니다.

### Antigravity

로컬 저장소에서 Antigravity 전용 생성 트리인 `harness/pstack/antigravity`를 검증한 뒤 전역 플러그인으로 설치합니다.

```bash
agy plugin validate --strict ./harness/pstack/antigravity
agy plugin install ./harness/pstack/antigravity
agy plugin list
```

전역 설치 대신 특정 워크스페이스에서만 사용하려면 워크스페이스 루트의 `.agents/plugins.json`에 생성 트리를 등록합니다.

```json
{
  "entries": [
    {
      "path": "LStack/harness/pstack",
      "include_only": ["antigravity"]
    }
  ]
}
```

설치하거나 등록한 뒤에는 다음 턴부터 스킬과 `poteto-agent`, `comment-sicko` 서브에이전트, 대화별 Poteto 모드 훅이 자동으로 로드됩니다.

## 대화별 Poteto 모드 유지

<mark>**한 번 켜면 현재 대화에서 스킬 이름을 반복해서 입력하지 않아도 됩니다.**</mark> 기본 상태는 꺼짐입니다. 로컬 Codex에서 플러그인 훅을 사용하며, 최초 사용과 훅 정의 변경 시 `/hooks`에서 내용을 검토하고 신뢰해야 합니다.

| 동작 | 입력 |
| --- | --- |
| 켜기 | `poteto 모드 켜줘` |
| 끄기 | `poteto 모드 꺼줘` |
| 상태 확인 | `poteto 모드 상태` |

입력의 첫 줄을 위 문구로 작성합니다. 다음 줄부터 작업을 적으면 모드 변경과 작업 요청을 함께 처리합니다. 영어 입력은 `poteto mode on`, `poteto mode off`, `poteto mode status`를 사용합니다.

같은 대화를 재개하거나 압축해도 상태를 유지합니다. 새 대화, 대화 분기, `/clear` 후에는 꺼짐으로 시작합니다. 기존 `$pstack:poteto-mode 작업` 호출은 해당 요청에만 적용됩니다.

훅은 매 요청에 짧은 스킬 참조만 전달하고, 모델 호출이나 대화 기록 저장을 하지 않습니다. 모델과 권한 설정은 유지합니다. 클라우드에서 대화를 실행하는 환경은 로컬 플러그인 훅을 지원하지 않으므로 요청마다 스킬을 직접 호출합니다. [Codex 훅 지원 범위](https://learn.chatgpt.com/docs/hooks)

Codex CLI 0.166.0에서는 표준 Agent Plugins 형식의 훅을 로더가 제외하므로 LStack은 훅을 지원하는 `.codex-plugin/plugin.json`으로 설치합니다. Claude용 배포본을 생성하는 공통 매니페스트는 `pstack/plugin.template.json`에 보관합니다.

Antigravity에서는 `harness/pstack/antigravity/hooks.json`이 `SessionStart`와 턴 시작 시점의 `PreInvocation`(`invocationNum == 0`)에서 같은 `poteto_mode.py`를 실행합니다. 첫 줄 명령으로 한국어와 영어 문구 외에 `/poteto-mode on`, `/poteto-mode off`, `/poteto-mode status`도 인식하며, 대화별 상태는 `PLUGIN_DATA`에 저장하고 `PLUGIN_DATA`가 없는 워크스페이스 직접 로드 환경에서는 `<artifactDirectoryPath>/scratch/lstack`에 저장합니다.

## 모델

### Codex

| 작업 | 모델 | 추론 강도 |
| --- | --- | --- |
| 일반 조사와 구현 | GPT-6.2 Sol | medium |
| 설계와 독립 리뷰, 어려운 디버깅 | GPT-6.2 Sol | high |
| 명시적으로 요청한 특정 판단 | GPT-6.2 Astra | low |

Astra는 자동으로 호출하지 않습니다. 메인 대화의 모델 설정은 실행할 때 결정하며, 플러그인은 메인 모델을 변경하지 않습니다.

역할별 설정은 `$CODEX_HOME/pstack-models.md`에서 읽으며 기본 위치는 `~/.codex/pstack-models.md`입니다. 파일이 없으면 [LifeMash 기본 설정](pstack/docs/harness/codex/pstack-models.md)을 복사합니다. 기존 파일은 유지하고, `$pstack:setup-pstack`으로 사용 가능한 모델과 추론 강도를 확인한 뒤 변경합니다. `모델@추론강도`를 쓰며 `auto`와 `inherit-parent`는 대화의 설정을 따릅니다. 자세한 연결은 [Codex 호환 지침](pstack/docs/harness/codex.md)에 있습니다.

### Antigravity

| 작업 | 서브에이전트 티어 | 적용 모델 |
| --- | --- | --- |
| 일반 조사, 구현, 판단 | `inherit` | 메인 대화의 Gemini 모델 상속 |
| 설계, 성능, 독립 리뷰 | `pro` | 상위 추론 티어 |
| 단순 반복 작업, 스웜 워커 | `flash` | 고속 경량 티어 |

메인 대화는 Antigravity에서 선택한 Gemini 모델(예: Gemini 4 Neon, Gemini 4 Carbon)과 추론 설정을 그대로 유지하며, 플러그인은 메인 모델을 바꾸지 않습니다. 서브에이전트 역할별 설정은 `~/.gemini/config/pstack-models.md`에서 읽고 파일이 없으면 [Antigravity 기본 설정](pstack/docs/harness/antigravity/pstack-models.md)을 복사합니다. 도구와 모델 매핑 전체는 [Antigravity 호환 지침](pstack/docs/harness/antigravity.md)에 있습니다.

## pstack 업데이트 반영

<mark>**원본 `cursor/plugins`의 `main`에 반영된 pstack 변경을 가져옵니다.**</mark> 이전에 반영한 커밋은 [원본 기록](pstack/docs/harness/upstream.json)에서 확인할 수 있습니다.

```bash
git fetch upstream main
```

기록된 커밋과 `upstream/main`의 pstack 변경을 비교해 적용합니다. LStack의 Codex 호환 지침과 대화 모드 훅을 유지하고, 아래 검증을 실행한 뒤 원본 기록을 갱신합니다.

## 로컬 개발

```bash
node scripts/validate-plugins.mjs
node scripts/configure-lstack-codex.mjs --check
node scripts/generate-pstack-harness-trees.mjs --check
python3 -m unittest discover -s pstack/hooks/tests
node --disable-warning=ExperimentalWarning --test pstack/skills/*/scripts/test/*.test.ts
agy plugin validate --strict harness/pstack/antigravity
codex plugin marketplace add "$PWD"
codex plugin add pstack@lifemash
```

스킬을 추가하거나 호환 지침 연결을 갱신할 때는 다음 명령을 실행합니다.

```bash
node scripts/configure-lstack-codex.mjs
node scripts/generate-pstack-harness-trees.mjs
```

GitHub 설치본을 갱신할 때는 마켓플레이스를 갱신하고 플러그인을 다시 설치합니다.

```bash
codex plugin marketplace upgrade lifemash
codex plugin remove pstack@lifemash
codex plugin add pstack@lifemash
```

## 출처

원본은 [cursor/plugins의 pstack](https://github.com/cursor/plugins/tree/main/pstack)입니다. 원본의 MIT 라이선스와 저작권 표기를 유지합니다.

`cursor-team-kit`에서 가져온 `deslop`, `control-cli`, `control-ui`도 함께 배포합니다. [Cursor의 MIT 라이선스](pstack/LICENSE-cursor-team-kit)를 포함하며, 세 스킬의 본문은 원본 그대로 유지합니다.
