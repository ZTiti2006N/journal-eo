<template>
  <ion-page>
    <ion-content :fullscreen="true" class="landing-content">
      <main id="accueil" class="landing-shell">
        <header class="topbar">
          <a class="brand" href="#accueil" aria-label="Journal de trading, accueil">
            <svg class="brand-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path d="M3 25.5 12.2 12l5.2 7.1 5.2-10.6L33 25.5H3Z" fill="currentColor" />
              <path d="M3 29h30" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <span>TRADE<span class="brand-accent">JOURNAL</span></span>
          </a>

          <nav class="topbar-actions" aria-label="Compte">
            <ion-button class="login-button" fill="clear" router-link="/login">Connexion</ion-button>
            <ion-button class="signup-button" router-link="/register">Commencer</ion-button>
          </nav>
        </header>

        <section class="hero" aria-labelledby="hero-title">
          <div class="hero-copy">
            <div class="eyebrow">
              <span class="market-dots" aria-hidden="true">
                <i></i>
                <i></i>
                <i></i>
              </span>
              <span>Tout votre trading, au même endroit</span>
            </div>

            <h1 id="hero-title">Votre espace <span>pour trader.</span></h1>
            <p class="hero-description">
              Notez vos trades, suivez vos performances et prenez de meilleures décisions grâce à votre journal de
              trading.
            </p>

            <div class="hero-actions">
              <ion-button class="primary-cta" router-link="/register">
                Créer mon journal
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
              </ion-button>
              <ion-button class="secondary-cta" fill="outline" router-link="/login">J’ai déjà un compte</ion-button>
            </div>
            <p class="reassurance">Simple à prendre en main · Pensé pour les traders</p>
          </div>

          <ul class="feature-list" aria-label="Fonctionnalités">
            <li><ion-icon :icon="bookOutline" aria-hidden="true" /><span>Journal</span></li>
            <li><ion-icon :icon="statsChartOutline" aria-hidden="true" /><span>Statistiques</span></li>
            <li><ion-icon :icon="analyticsOutline" aria-hidden="true" /><span>Analyses</span></li>
            <li><ion-icon :icon="barChartOutline" aria-hidden="true" /><span>Performance</span></li>
            <li><ion-icon :icon="notificationsOutline" aria-hidden="true" /><span>Suivi</span></li>
          </ul>
        </section>

        <section class="preview-card" aria-label="Aperçu de l’interface du journal">
          <div class="preview-sidebar" aria-hidden="true">
            <span class="sidebar-logo"></span>
            <span class="sidebar-link active"></span>
            <span class="sidebar-link"></span>
            <span class="sidebar-link"></span>
            <span class="sidebar-link"></span>
          </div>

          <div class="preview-main">
            <header class="preview-heading">
              <div>
                <p class="preview-kicker">APERÇU DE L’INTERFACE</p>
                <h2>Vue d’ensemble</h2>
              </div>
              <span class="period-pill">Cette semaine <span aria-hidden="true">⌄</span></span>
            </header>

            <div class="preview-metrics">
              <article class="preview-metric featured-metric">
                <p>Résultat net</p>
                <strong>+2 480,50 <small>€</small></strong>
                <span class="positive-change">↗ +8,24 %</span>
                <svg class="equity-chart" viewBox="0 0 440 92" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stop-color="#2488ff" stop-opacity=".28" />
                      <stop offset="1" stop-color="#2488ff" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 75 37 66 70 70 108 45 144 54 180 38 216 48 250 22 286 36 325 14 360 28 399 9 440 17V92H0Z"
                    fill="url(#chart-fill)"
                  />
                  <path
                    d="M0 75 37 66 70 70 108 45 144 54 180 38 216 48 250 22 286 36 325 14 360 28 399 9 440 17"
                    fill="none"
                    stroke="#2488ff"
                    stroke-width="2.5"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
              </article>
              <article class="preview-metric">
                <p>Taux de réussite</p>
                <strong>68<small>%</small></strong>
                <span class="metric-note">sur la période</span>
              </article>
              <article class="preview-metric">
                <p>Trades analysés</p>
                <strong>24</strong>
                <span class="metric-note">ce mois-ci</span>
              </article>
            </div>

            <div class="preview-footer">
              <span><i class="status-dot"></i> Courbe de performance</span>
              <span class="footer-period">Évolution du capital</span>
            </div>
          </div>
        </section>

        <footer class="landing-footer">
          <span>Un journal clair. Des décisions plus sereines.</span>
          <span class="footer-spark" aria-hidden="true">✦</span>
        </footer>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  analyticsOutline,
  barChartOutline,
  bookOutline,
  notificationsOutline,
  statsChartOutline,
} from 'ionicons/icons';
</script>

<style scoped>
.landing-content {
  --background: var(--jt-background);
  --color: var(--jt-text-primary);
}

.landing-shell {
  position: relative;
  isolation: isolate;
  min-height: 100%;
  overflow: hidden;
  padding: 0 20px 24px;
  background:
    radial-gradient(ellipse at 50% 25%, rgba(19, 76, 158, 0.16), transparent 46%),
    linear-gradient(rgba(67, 99, 155, 0.075) 1px, transparent 1px),
    linear-gradient(90deg, rgba(67, 99, 155, 0.075) 1px, transparent 1px), var(--jt-background);
  background-size:
    auto,
    40px 40px,
    40px 40px,
    auto;
  color: var(--jt-text-primary);
}

.landing-shell::before {
  position: absolute;
  z-index: -1;
  top: 0;
  left: 50%;
  width: min(100%, 840px);
  height: 520px;
  transform: translateX(-50%);
  background: radial-gradient(ellipse, rgba(12, 73, 165, 0.15), transparent 68%);
  content: '';
  pointer-events: none;
}

.topbar {
  display: flex;
  width: min(100%, 1120px);
  min-height: 68px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 auto;
  border-bottom: 1px solid rgba(148, 163, 199, 0.13);
}

.brand {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 7px;
  color: var(--jt-text-primary);
  font-size: 0.84rem;
  font-weight: 800;
  letter-spacing: 0.045em;
  text-decoration: none;
  white-space: nowrap;
}

.brand-mark {
  width: 27px;
  flex: 0 0 auto;
  color: var(--jt-accent);
}

.brand-accent {
  color: var(--jt-accent);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.topbar ion-button {
  min-height: 40px;
  margin: 0;
  font-size: 0.73rem;
  font-weight: 650;
  --border-radius: 10px;
}

.login-button {
  --color: #d3ddf8;
  --padding-start: 10px;
  --padding-end: 10px;
}

.signup-button {
  --background: var(--jt-accent);
  --background-hover: var(--ion-color-primary-tint);
  --color: #fff;
  --padding-start: 14px;
  --padding-end: 14px;
  --box-shadow: 0 5px 18px rgba(24, 121, 237, 0.2);
}

.hero {
  width: min(100%, 760px);
  margin: 0 auto;
  padding: 54px 0 28px;
  text-align: center;
}

.eyebrow {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 5px 12px;
  border: 1px solid rgba(129, 153, 202, 0.2);
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.62);
  color: #c5d2f3;
  font-size: 0.72rem;
  font-weight: 550;
}

.market-dots {
  display: inline-flex;
  align-items: center;
  padding-left: 3px;
}

.market-dots i {
  width: 14px;
  height: 14px;
  margin-left: -3px;
  border: 2px solid #10182a;
  border-radius: 50%;
  background: #348dff;
}

.market-dots i:nth-child(2) {
  background: #8c6bff;
}

.market-dots i:nth-child(3) {
  background: #35c99a;
}

.hero h1 {
  max-width: 680px;
  margin: 20px auto 0;
  color: #f5f7ff;
  font-size: clamp(2.5rem, 11vw, 4.8rem);
  font-weight: 760;
  letter-spacing: -0.07em;
  line-height: 0.99;
}

.hero h1 span {
  display: block;
  color: var(--jt-accent);
}

.hero-description {
  max-width: 560px;
  margin: 18px auto 0;
  color: #a7b5d6;
  font-size: 0.92rem;
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 24px auto 0;
}

.hero-actions ion-button {
  width: 100%;
  min-height: 49px;
  margin: 0;
  font-size: 0.86rem;
  font-weight: 700;
  --border-radius: 11px;
}

.primary-cta {
  --background: var(--jt-accent);
  --background-hover: var(--ion-color-primary-tint);
  --color: #fff;
  --box-shadow: 0 8px 26px rgba(24, 121, 237, 0.24);
}

.primary-cta svg {
  width: 18px;
  height: 18px;
  margin-left: 7px;
}

.secondary-cta {
  --background: rgba(12, 17, 31, 0.72);
  --background-hover: rgba(31, 43, 69, 0.9);
  --border-color: rgba(143, 162, 201, 0.3);
  --color: #e3e9f8;
}

.reassurance {
  margin: 13px 0 0;
  color: #7f90b8;
  font-size: 0.69rem;
}

.feature-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 9px;
  margin: 30px 0 0;
  padding: 0;
  list-style: none;
}

.feature-list li {
  display: inline-flex;
  min-height: 39px;
  flex: 1 1 calc(33.333% - 9px);
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 6px 8px;
  border: 1px solid rgba(106, 134, 191, 0.16);
  border-radius: 10px;
  background: rgba(11, 18, 33, 0.8);
  color: #cbd6f0;
  font-size: 0.69rem;
  white-space: nowrap;
}

.feature-list ion-icon {
  color: #4094ff;
  font-size: 1rem;
}

.preview-card {
  display: flex;
  width: min(100%, 1000px);
  min-height: 244px;
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid rgba(48, 137, 255, 0.66);
  border-radius: 16px;
  background: #0c1220;
  box-shadow:
    0 0 0 1px rgba(34, 111, 226, 0.13),
    0 20px 50px rgba(0, 0, 0, 0.32),
    0 0 50px rgba(18, 105, 227, 0.08);
}

.preview-sidebar {
  display: none;
}

.preview-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  padding: 16px;
}

.preview-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.preview-kicker {
  margin: 0 0 4px;
  color: #6f82a9;
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.11em;
}

.preview-heading h2 {
  margin: 0;
  color: #eaf0ff;
  font-size: 0.92rem;
  font-weight: 680;
  letter-spacing: -0.025em;
}

.period-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid rgba(120, 144, 187, 0.2);
  border-radius: 7px;
  color: #aebbd7;
  font-size: 0.6rem;
  white-space: nowrap;
}

.preview-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}

.preview-metric {
  position: relative;
  min-width: 0;
  min-height: 98px;
  overflow: hidden;
  padding: 11px 10px;
  border: 1px solid rgba(130, 151, 191, 0.13);
  border-radius: 9px;
  background: rgba(17, 25, 42, 0.82);
}

.preview-metric p {
  margin: 0;
  color: #8d9cbb;
  font-size: 0.61rem;
}

.preview-metric strong {
  display: block;
  margin-top: 7px;
  color: #f2f5ff;
  font-size: clamp(1.05rem, 5vw, 1.45rem);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  line-height: 1.1;
  white-space: nowrap;
}

.preview-metric strong small {
  font-size: 0.7em;
  font-weight: 600;
}

.featured-metric {
  grid-column: 1 / -1;
  min-height: 132px;
}

.featured-metric strong {
  display: inline-block;
  margin-right: 8px;
}

.positive-change {
  color: #40d2a2;
  font-size: 0.64rem;
  font-weight: 650;
}

.metric-note {
  display: block;
  margin-top: 5px;
  color: #7081a2;
  font-size: 0.57rem;
}

.equity-chart {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 52px;
}

.preview-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 12px;
  color: #90a0bf;
  font-size: 0.58rem;
}

.preview-footer > span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--jt-accent);
  box-shadow: 0 0 8px rgba(56, 143, 255, 0.6);
}

.footer-period {
  color: #667795;
}

.landing-footer {
  display: flex;
  width: min(100%, 1000px);
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 20px auto 0;
  color: #7585a8;
  font-size: 0.68rem;
  text-align: center;
}

.footer-spark {
  color: var(--jt-accent);
}

@media (min-width: 600px) {
  .landing-shell {
    padding-right: 30px;
    padding-left: 30px;
  }

  .topbar {
    min-height: 76px;
  }

  .hero {
    padding-top: 76px;
    padding-bottom: 34px;
  }

  .hero-description {
    font-size: 1rem;
  }

  .hero-actions {
    flex-direction: row;
    justify-content: center;
    gap: 12px;
  }

  .hero-actions ion-button {
    width: auto;
    min-width: 176px;
  }

  .feature-list {
    gap: 12px;
    margin-top: 38px;
  }

  .feature-list li {
    flex: 0 0 auto;
    min-height: 42px;
    padding: 7px 13px;
    font-size: 0.75rem;
  }

  .preview-card {
    border-radius: 20px;
  }

  .preview-main {
    padding: 22px;
  }

  .preview-metrics {
    grid-template-columns: 2fr 1fr 1fr;
    gap: 12px;
    margin-top: 18px;
  }

  .featured-metric {
    grid-column: auto;
  }
}

@media (min-width: 900px) {
  .landing-shell {
    padding-right: 40px;
    padding-left: 40px;
  }

  .hero {
    padding-top: 92px;
  }

  .preview-card {
    min-height: 280px;
  }

  .preview-sidebar {
    display: flex;
    width: 54px;
    flex: 0 0 54px;
    flex-direction: column;
    align-items: center;
    gap: 19px;
    padding: 21px 0;
    border-right: 1px solid rgba(130, 151, 191, 0.12);
    background: rgba(9, 14, 25, 0.85);
  }

  .sidebar-logo {
    width: 20px;
    height: 20px;
    margin-bottom: 5px;
    border-radius: 6px;
    background: linear-gradient(135deg, #51a3ff, #1269d5);
  }

  .sidebar-link {
    width: 19px;
    height: 19px;
    border-radius: 6px;
    background: rgba(108, 132, 178, 0.24);
  }

  .sidebar-link.active {
    background: rgba(45, 136, 255, 0.85);
    box-shadow: 0 0 16px rgba(45, 136, 255, 0.24);
  }

  .preview-main {
    padding: 24px 28px;
  }

  .preview-metric {
    min-height: 148px;
    padding: 15px;
  }

  .featured-metric {
    min-height: 166px;
  }

  .equity-chart {
    height: 72px;
  }

  .preview-metric p {
    font-size: 0.68rem;
  }

  .preview-metric strong {
    font-size: 1.5rem;
  }

  .preview-footer {
    font-size: 0.66rem;
  }

  .landing-footer {
    justify-content: space-between;
  }
}

@media (max-width: 360px) {
  .landing-shell {
    padding-right: 14px;
    padding-left: 14px;
  }

  .brand {
    gap: 4px;
    font-size: 0.76rem;
  }

  .brand-mark {
    width: 24px;
  }

  .topbar-actions {
    gap: 0;
  }

  .topbar ion-button {
    font-size: 0.68rem;
  }

  .login-button {
    --padding-start: 7px;
    --padding-end: 7px;
  }

  .signup-button {
    --padding-start: 10px;
    --padding-end: 10px;
  }

  .hero {
    padding-top: 42px;
  }

  .hero h1 {
    font-size: 2.45rem;
  }

  .feature-list li {
    flex-basis: calc(50% - 9px);
  }
}
</style>
