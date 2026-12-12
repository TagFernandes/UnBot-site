function detectBrand(digits) {
  if (!digits) return 'UNBOT PAY';
  if (/^4/.test(digits)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'MASTERCARD';
  if (/^3[47]/.test(digits)) return 'AMEX';
  if (/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(digits)) return 'ELO';
  if (/^(606282|3841)/.test(digits)) return 'HIPERCARD';
  return 'CRÉDITO';
}

function formatPreviewNumber(rawDigits) {
  const clean = (rawDigits || '').replace(/\D/g, '').slice(0, 16);
  const padded = clean.padEnd(16, '•');
  return padded.replace(/(.{4})/g, '$1 ').trim();
}

export default function CreditCardPreview({
  number = '',
  holder = '',
  month = '',
  year = '',
  cvv = '',
  flipped = false,
}) {
  const digits = number.replace(/\D/g, '');
  const brand = detectBrand(digits);
  const displayNumber = formatPreviewNumber(digits);
  const displayHolder = holder.trim() || 'SEU NOME NO CARTÃO';
  const displayMonth = month ? month.padStart(2, '0') : 'MM';
  const displayYear = year ? year.slice(-2).padStart(2, '0') : 'AA';
  const displayCvv = cvv || '•••';

  return (
    <div className="ubp-cc-scene" aria-hidden="true">
      <div className={`ubp-cc${flipped ? ' is-flipped' : ''}`}>
        {/* Frente */}
        <div className="ubp-cc__face ubp-cc__front">
          <div className="ubp-cc__top">
            <div className="ubp-cc__chip" />
            <span className="ubp-cc__brand">{brand}</span>
          </div>

          <div className="ubp-cc__number">{displayNumber}</div>

          <div className="ubp-cc__bottom">
            <div className="ubp-cc__meta">
              <span className="ubp-cc__label">Titular</span>
              <span className="ubp-cc__val">{displayHolder}</span>
            </div>
            <div className="ubp-cc__meta ubp-cc__meta--right">
              <span className="ubp-cc__label">Validade</span>
              <span className="ubp-cc__val">
                {displayMonth}/{displayYear}
              </span>
            </div>
          </div>
        </div>

        {/* Verso */}
        <div className="ubp-cc__face ubp-cc__back">
          <div className="ubp-cc__stripe" />
          <div className="ubp-cc__cvv-wrap">
            <span className="ubp-cc__label">Código de segurança (CVV)</span>
            <div className="ubp-cc__cvv-box">{displayCvv}</div>
          </div>
          <div className="ubp-cc__back-note">
            <span>PAGSEGURO ENCRYPTED</span>
            <span>{brand}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
