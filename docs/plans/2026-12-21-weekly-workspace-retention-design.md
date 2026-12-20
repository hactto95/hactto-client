# Hactto 주간 로또 워크스페이스 · 백테스트 · 복기/기록장 · 배지/업적 설계서

- **작성일**: 2026-12-21
- **기반 토론 결정안**: `~/Documents/Debates/debate_decision_hactto-retention-workspace-design.md`
- **목표**: `/generate`·`/analyze` 이후 즉각 이탈을 방지하고, **생성 → 백테스트 실험 → 주간 조합 포트폴리오 → 토요일 자동 채점 복기 + 배지/업적**으로 이어지는 개인화 주간 루프 구축.

## 1. 정보 구조(IA) 및 네비게이션
- 상단 네비게이션 첫 그룹으로 **`내 이번 주 로또`** 신설:
  - 대시보드 (`/home`)
  - 이번 주 내 조합 (`/portfolio`)
  - 역대 회차 백테스트 (`/backtest`)
  - 내 당첨 복기·업적 (`/my-report`)
- 기존 16개 메뉴는 모두 유지하되 `/generate`·`/analyze` 결과 모달 하단에 `Next-Action Dock` (`[이번 주 조합에 담기]`, `[역대 회차 백테스트]`)을 추가해 이탈 지점을 직접 연결.

## 2. 홈 대시보드 (`/home`) — 비로그인 퍼스트 원칙
- **로그인 유저**: 최상단에 `MyWeeklyCommandCenter`(이번 주 조합 수, 구매 체크 수, 균형 점수, 45개 커버리지 바, 토요일 자동 채점 복기 배너, 장착 배지 칩, 달성 임박 업적 1건) 배치.
- **비로그인 유저**: 최상단(Above the Fold)에 블러 장벽을 두지 않고 기존 최신 당첨번호 리포트를 유지. 히어로 아래 슬림한 워크스페이스 소개 배너(`[무료 백테스트 해보기]` + `[로그인하고 내 조합 관리]`)로 자연스럽게 유도.
- 기존 `LottoAnalysisCard` 심층 패턴 리포트는 네이티브 `<details><summary>` 접기/펼치기(Modern Web Guidance 준수)로 감싸 세로 피로도 최소화.

## 3. 신설 3개 메뉴 및 건전 프레이밍
1. **이번 주 내 조합 (`/portfolio`)**: 1~45 번호 커버리지 히트맵, 3회+ 중복 과열 경고, 조합 균형 점수(0~100), 게임별 구매 체크/메모/삭제/백테스트 바로가기.
2. **역대 회차 백테스트 (`/backtest`)**: 제1회~최신 회차 전체 시뮬레이션(인메모리 캐시 < 5ms), 등수별 당첨 횟수, 최고 등수, 아까웠던 회차 TOP 3, **볼 1개 실시간 스왑 Before vs After 비교**, 독립 시행 안내 문구 상시 병기, 비로그인 1회 무료 체험 지원.
3. **내 당첨 복기·업적 (`/my-report`)**:
   - 탭 1 `[주간 복기 & 기록]`: 회차별 자동 채점 결과(`±1` 아차상 배지, 토요일 20:00~20:50 `PENDING` 처리), 전략 선택 히스토리, `<details>` 옵트인 **내 로또 가계부(누적 투자/당첨/ROI & 주간 예산 한도)**.
   - 탭 2 `[업적 & 배지]`: 코어 8종 업적 진행률 바 + 인라인 SVG 등급 엠블럼(Bronze~Platinum) + 대표 배지 장착 토글.

## 4. 백엔드 아키텍처 (`hactto-api`)
- **DB 모델**: `WeeklyPortfolioItem` (`weekly_portfolio_item`), `UserAchievement` (`user_achievement`), `User.equippedBadgeKey`, `User.weeklyBudget`.
- **API**:
  - `GET /workspace/dashboard-summary`
  - `GET / POST / PATCH / DELETE /workspace/portfolio`
  - `POST /backtest/simulate` (Public + Optional JWT)
  - `GET /workspace/my-report`, `PATCH /workspace/budget`
  - `GET /achievements`, `PATCH /achievements/equip`
- **저결합 배지 설계**: `User.equippedBadgeKey` 비정규화로 커뮤니티 목록 조인 부하 방지, 업적 진행도 업데이트는 멱등성 보장.
