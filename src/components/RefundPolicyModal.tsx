import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface RefundPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RefundPolicyModal: React.FC<RefundPolicyModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="admin-modal-overlay z-[1100]" onClick={onClose}>
      <div
        className="glass-card max-w-[680px] w-[90%] max-h-[85vh] h-auto flex flex-col pt-6 px-4 sm:px-[30px] pb-5 relative animate-[fadeIn_0.3s_ease-out] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center border-b border-glass-border pb-4 mb-5">
          <h2 className="logo-glow text-[1.4rem] m-0 font-bold text-primary-cyan">
            hactto 결제 및 환불 규정
          </h2>
          <button
            onClick={onClose}
            className="bg-transparent hover:bg-surface border-none text-dim hover:text-main text-2xl cursor-pointer flex items-center justify-center w-[30px] h-[30px] rounded-full transition-all duration-200"
          >
            &times;
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="scroll-y-container flex-1 overflow-y-auto pr-2 text-[0.9rem] leading-[1.7] text-dim text-left">
          <p className="mb-[15px]">
            hactto 서비스를 이용해 주셔서 감사합니다. hactto의 유료 충전 수단(혼
            단건 충전) 및 무제한 구독 서비스의 결제 취소 및 환불에 관한 세부
            규정은 다음과 같습니다.
          </p>

          <h3 className="text-[1.1rem] text-main mt-5 mb-2 font-semibold">
            1. 혼(Hon) 단건 충전 환불 규정
          </h3>
          <p className="mb-2.5">
            구매한 혼(Hon)에 대해서는 환불 요청 시 아래와 같이 위약금 및
            사용분의 정가를 공제한 금액을 환불합니다.
          </p>
          <ul className="pl-5 mb-[15px] list-disc">
            <li>
              <strong>위약금 공제</strong>: 결제 완료된 원래 충전 금액의{' '}
              <strong>10%</strong>를 위약금으로 공제합니다.
            </li>
            <li>
              <strong>사용분 공제</strong>: 사용한 혼의 개수당 정가인{' '}
              <strong>50원</strong>으로 계산하여 차감합니다. (할인 상품 구매
              시에도 동일하게 정가인 50원으로 일괄 적용됩니다.)
            </li>
            <li>
              <strong>환불 금액 산식</strong>:
              <div className="bg-surface border border-glass-border p-3 rounded-md my-2.5 text-primary-cyan text-center text-[0.8rem] font-semibold break-keep whitespace-normal overflow-x-auto box-border">
                환불 금액 = 결제 금액 - (결제 금액 × 10%) - (사용한 혼 개수 ×
                50원)
              </div>
            </li>
            <li>
              <strong>선입선출(FIFO) 활성 결제 기준</strong>: 이미 전액 소진된
              과거 충전 건은 신규 충전 환불 계산에서 제외되며, 현재 보유 중인
              유료 HON에 대응하는 최근 활성 충전 결제 건만을 기준으로
              산정합니다.
            </li>
            <li>
              <strong>무료 HON 제외</strong>: 가입 이벤트·미니게임·관리자 지급
              등으로 제공된 무료 HON은 환불 가능 잔액 산정 시 제외(보호)됩니다.
            </li>
            <li>
              <strong>0원 환불 보호</strong>: 위 산식에 따른 계산 결과 환불
              잔액이 0원 이하일 경우 환불이 불가능하며, 이 경우 회원의 보유 유료
              HON은 차감되지 않습니다.
            </li>
          </ul>

          <h3 className="text-[1.1rem] text-main mt-5 mb-2 font-semibold">
            2. 무제한 구독권 환불 규정 (월간 및 연간)
          </h3>
          <p className="mb-2.5">
            정기 구독 상품(월간 12,000원/월, 연간 100,000원/년)의 환불 규정은
            아래와 같습니다. (결제 후 사용된 서비스 가치는 &apos;예측 생성 시
            알고리즘 정가 HON × 50원&apos;과 &apos;개인 당첨번호 분석 1건당
            250원&apos;을 합산하여 계산합니다.)
          </p>
          <ul className="pl-5 mb-[15px] list-disc">
            <li>
              <strong>결제일로부터 7일 이내</strong>:
              <ul className="pl-[15px] mt-1 mb-2 list-[circle]">
                <li>
                  서비스 미사용: <strong>100% 전액 환불</strong>
                </li>
                <li>
                  서비스 사용 시:{' '}
                  <strong>
                    결제 기준 금액 - (결제 기준 금액 × 10% 위약금) - 서비스 사용
                    금액
                  </strong>
                </li>
              </ul>
            </li>
            <li>
              <strong>결제일로부터 7일 경과 후</strong>:
              <ul className="pl-[15px] mt-1 mb-2 list-[circle]">
                <li>
                  서비스 미사용:{' '}
                  <strong>
                    결제 기준 금액 - (결제 기준 금액 × 10% 위약금)
                  </strong>
                </li>
                <li>
                  서비스 사용 시:{' '}
                  <strong>
                    결제 기준 금액 - (결제 기준 금액 × 10% 위약금) - 서비스 사용
                    금액
                  </strong>
                </li>
              </ul>
            </li>
            <li>
              <strong>유료 HON 구독 전환 할인 및 환불</strong>: 보유 중인 유료
              HON은 실제 결제 단가 비례 원가(FIFO 기준)로 환산되어 월간·연간
              구독권 결제 시 자동 할인(무료 기간 및 잔여 크레딧 이월)됩니다.
              환불 기준 금액은 실제 추가 결제한 현금과 전환된 유료 HON 원가를
              합산하여 산정하며, 환불 승인 시 추가 결제 현금분은 원결제 수단
              취소로 우선 환불되고 미사용 전환 크레딧 잔여분은 유료 HON 잔액으로
              복구됩니다.
            </li>
            <li>
              <strong>하위 모델 결제 제한</strong>: 활성 구독 또는 해지 예약 후
              유효기간이 남은 구독을 보유한 동안에는 중복 결제 방지를 위해 하위
              모델(HON 단건 충전, 연간 구독 중 월간 구독 등) 결제가 제한됩니다.
            </li>
            <li>
              <strong>구독 취소(자동 결제 해지 예약) 및 잔여 기간 보장</strong>:
              상점 내 &apos;구독 해지하기&apos; 버튼을 통해 언제든 자동 결제를
              해지할 수 있으며, 이미 결제 완료되었거나 유료 HON 전환으로 확보된
              무료 이용 기간(만료일)까지는 무제한 분석 서비스를 정상 이용할 수
              있습니다.
            </li>
          </ul>

          <h3 className="text-[1.1rem] text-main mt-5 mb-2 font-semibold">
            3. 무료 체험 이벤트 예외 및 환불 신청 절차
          </h3>
          <p className="mb-2.5">
            정식 결제 오픈 전 무료 체험 이벤트 기간에 제공된 체험 HON 및 체험
            구독권은 실제 요금이 청구되지 않았으므로 환불 대상에서 제외되며,
            정식 결제 전환 시 일괄 회수됩니다.
          </p>
          <p className="mb-[15px]">
            환불 요청은 상단 메뉴의 <strong>1:1 문의</strong>(환불 문의 유형)
            또는 공식 이메일(<strong>hactto95@gmail.com</strong>)을 통해 접수할
            수 있으며, 접수 후 영업일 기준 3일 이내에 환불 예정 금액 안내 및
            최종 수락 즉시 결제 취소를 진행합니다. (진행 중인 환불 문의가 있는
            동안에는 정산 정합성 보호를 위해 추가 결제가 일시 제한됩니다.)
          </p>
        </div>

        {/* Footer */}
        <div className="border-t border-glass-border pt-[15px] mt-[15px] flex justify-end">
          <button
            onClick={onClose}
            className="secondary-btn px-5 py-2 rounded-[20px] text-[0.85rem] font-semibold bg-surface hover:bg-surface-hover border border-glass-border text-main cursor-pointer transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
