export function HeroGuaranteeCard() {
  return (
    <aside className="hero-guarantee-wrap" aria-label="Our Confidence Guarantee: 15 days, Get 15% Course Fee Refund">
      <div className="hero-guarantee-card">
        {/* Top Overlapping 3D Gold & Royal Blue Shield Badge */}
        <div className="hero-guarantee-shield" aria-hidden="true">
          <svg viewBox="0 0 110 120" fill="none" className="hero-guarantee-shield-svg">
            <defs>
              <linearGradient id="guaranteeShieldGoldOuter" x1="12" y1="6" x2="98" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff3b0" />
                <stop offset="28%" stopColor="#f8d254" />
                <stop offset="65%" stopColor="#e4a81d" />
                <stop offset="100%" stopColor="#c4830c" />
              </linearGradient>
              <linearGradient id="guaranteeShieldGoldInner" x1="55" y1="8" x2="55" y2="110" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="45%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#b47408" />
              </linearGradient>
              <radialGradient id="guaranteeShieldBlue" cx="38%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#2692ff" />
                <stop offset="45%" stopColor="#0a5bd3" />
                <stop offset="100%" stopColor="#022970" />
              </radialGradient>
              <linearGradient id="guaranteeShieldGloss" x1="55" y1="14" x2="55" y2="62" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.34)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
              </linearGradient>
              <linearGradient id="guaranteeCheckGreen" x1="34" y1="38" x2="76" y2="75" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#6ee7b7" />
                <stop offset="40%" stopColor="#22c55e" />
                <stop offset="100%" stopColor="#16a34a" />
              </linearGradient>
            </defs>

            {/* Outer Gold Shield Rim */}
            <path
              d="M55 4 C69 12 84 15 98 16 C100 16.2 101.5 17.8 101.5 19.8 L101.5 52 C101.5 84.5 76.5 104.5 57.5 113.8 C55.9 114.6 54.1 114.6 52.5 113.8 C33.5 104.5 8.5 84.5 8.5 52 L8.5 19.8 C8.5 17.8 10 16.2 12 16 C26 15 41 12 55 4 Z"
              fill="url(#guaranteeShieldGoldOuter)"
              stroke="#fbe285"
              strokeWidth="1.2"
            />
            {/* Inner Gold Bevel */}
            <path
              d="M55 8.5 C67.8 15.8 81.5 18.7 94.5 19.6 C96.1 19.7 97.3 21 97.3 22.6 L97.3 51.8 C97.3 81.2 74.2 99.6 56.6 108.4 C55.6 108.9 54.4 108.9 53.4 108.4 C35.8 99.6 12.7 81.2 12.7 51.8 L12.7 22.6 C12.7 21 13.9 19.7 15.5 19.6 C28.5 18.7 42.2 15.8 55 8.5 Z"
              fill="url(#guaranteeShieldGoldInner)"
            />
            {/* Royal Blue Core */}
            <path
              d="M55 12.2 C66.8 18.9 79.4 21.7 91.2 22.5 C92.5 22.6 93.5 23.7 93.5 25 L93.5 51.6 C93.5 78.2 72.1 95.3 56.1 103.5 C55.4 103.9 54.6 103.9 53.9 103.5 C37.9 95.3 16.5 78.2 16.5 51.6 L16.5 25 C16.5 23.7 17.5 22.6 18.8 22.5 C30.6 21.7 43.2 18.9 55 12.2 Z"
              fill="url(#guaranteeShieldBlue)"
            />
            {/* Subtle Top Gloss */}
            <path
              d="M55 13.5 C66 19.8 78 22.4 89.8 23.3 L89.8 42 C72 52 38 52 20.2 42 L20.2 23.3 C32 22.4 44 19.8 55 13.5 Z"
              fill="url(#guaranteeShieldGloss)"
            />
            {/* Crisp Flat-Ended Green Checkmark */}
            <path
              d="M32.5 57.5 L40.2 49.8 L49.8 59.4 L71.2 38 L78.8 45.6 L49.8 74.8 Z"
              fill="url(#guaranteeCheckGreen)"
              stroke="#bbf7d0"
              strokeWidth="0.7"
            />
          </svg>
        </div>

        {/* Outer Gold Frame -> Inner Cream Ring -> Inner Card */}
        <div className="hero-guarantee-ring">
          <div className="hero-guarantee-inner">
            {/* Top Side Gold Accent Bars Flanking the Shield */}
            <div className="hero-guarantee-top-bars" aria-hidden="true">
              <span className="hero-guarantee-top-bar" />
              <span className="hero-guarantee-top-bar" />
            </div>

            <div className="hero-guarantee-body">
              <div className="hero-guarantee-col-left">
                <div className="hero-guarantee-heading">
                  <span className="hero-guarantee-kicker">Our Confidence</span>
                  <strong className="hero-guarantee-title">Guarantee</strong>
                </div>

                {/* Tapered Gold Divider */}
                <svg
                  className="hero-guarantee-gold-rule"
                  viewBox="0 0 280 6"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="guaranteeGoldRule" x1="0" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#d89b1c" stopOpacity="0.35" />
                      <stop offset="22%" stopColor="#eab938" />
                      <stop offset="50%" stopColor="#f6d365" />
                      <stop offset="78%" stopColor="#eab938" />
                      <stop offset="100%" stopColor="#d89b1c" stopOpacity="0.35" />
                    </linearGradient>
                  </defs>
                  <path d="M0 3 Q140 0.2 280 3 Q140 5.8 0 3 Z" fill="url(#guaranteeGoldRule)" />
                </svg>

                <p className="hero-guarantee-condition">
                  If you don’t feel more confident
                  <br />
                  in your communication within
                </p>

                <div className="hero-guarantee-days">15 days</div>
              </div>

              <div className="hero-guarantee-col-right">
                <div className="hero-guarantee-refund-box">
                  <div className="hero-guarantee-refund-amount">
                    <span className="hero-guarantee-get">Get</span>
                    <strong className="hero-guarantee-percent">15%</strong>
                  </div>
                  <div className="hero-guarantee-refund-label">Course Fee Refund</div>
                </div>

                <div className="hero-guarantee-thin-rule" aria-hidden="true" />

                <div className="hero-guarantee-tagline">
                  <span>Your Learning.</span>
                  <span>Our Responsibility.</span>
                </div>

                {/* Dynamic Double-Flick Blue Brush Swoosh */}
                <svg
                  className="hero-guarantee-swoosh"
                  viewBox="0 0 220 26"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M10 22 C56 11.5 130 4.5 210 2 C168 8 90 15 16 23.5 Z"
                    fill="#0e5ec7"
                  />
                  <path
                    d="M78 19.8 C116 14.8 156 11.2 194 9.5 C164 13.8 122 17.8 84 21 Z"
                    fill="#0e5ec7"
                  />
                </svg>
              </div>
            </div>

            {/* Bottom Curved Navy & Gold Corner Wave */}
            <svg
              className="hero-guarantee-bottom-wave"
              viewBox="0 0 400 72"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="guaranteeWaveNavy" x1="0" y1="0" x2="400" y2="72" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#032b6e" />
                  <stop offset="50%" stopColor="#063e96" />
                  <stop offset="100%" stopColor="#02245e" />
                </linearGradient>
                <linearGradient id="guaranteeWaveGold" x1="0" y1="0" x2="240" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#f5cf58" />
                  <stop offset="55%" stopColor="#ecc145" />
                  <stop offset="100%" stopColor="#d9a528" stopOpacity="0.6" />
                </linearGradient>
              </defs>
              {/* Gold Accent Ribbon along Bottom-Left Slope */}
              <path
                d="M0 4 C76 34 156 51 245 55 C166 56 82 42 0 18 Z"
                fill="url(#guaranteeWaveGold)"
              />
              {/* Deep Navy Sweeping Wave */}
              <path
                d="M0 15 C84 44 166 56 244 53 C306 50 358 32 400 10 L400 72 L0 72 Z"
                fill="url(#guaranteeWaveNavy)"
              />
            </svg>
          </div>
        </div>
      </div>
    </aside>
  )
}
