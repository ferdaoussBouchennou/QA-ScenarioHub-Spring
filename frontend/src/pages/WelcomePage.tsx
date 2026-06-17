import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { useWelcomeEffects } from '../hooks/useWelcomeEffects'
import '../assets/styles/welcome.css'

export function WelcomePage() {
  useWelcomeEffects()
  const { user } = useAuth()

  return (
    <div className="welcome-page">
      <header>
        <nav className="navbar navbar-expand-lg navbar-light navbar-custom fixed-top">
          <div className="container-fluid px-5">
            <Logo />
            <button
              className="navbar-toggler"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarNav"
              aria-controls="navbarNav"
              aria-expanded="false"
              aria-label="Menu"
            >
              <span className="navbar-toggler-icon" />
            </button>
            <div className="collapse navbar-collapse justify-content-between" id="navbarNav">
              <ul className="navbar-nav ms-auto mb-4 mb-lg-0">
                <li className="nav-item">
                  <a className="nav-link" href="#features">
                    Fonctionnalités
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#stats">
                    Statistiques
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#about">
                    À propos
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#contact">
                    Contact
                  </a>
                </li>
              </ul>
              <div className="d-flex gap-2 mt-2 mt-lg-0">
                {user ? (
                  <Link className="btn btn-primary-custom btn-header btn-sm btn-dark" to="/dashboard">
                    <i className="fas fa-tachometer-alt me-1" />
                    Tableau de Bord
                  </Link>
                ) : (
                  <>
                    <Link className="btn btn-outline-custom btn-header btn-sm" to="/login">
                      <i className="fas fa-sign-in-alt me-1" />
                      Connexion
                    </Link>
                    <Link className="btn btn-primary-custom btn-header btn-sm btn-dark" to="/register">
                      <i className="fas fa-user-plus me-1" />
                      Inscription
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>
      </header>

      <main>
        <section className="hero-section">
          <div className="container">
            <div className="row align-items-center">
              <div className="col-lg-6 mt-5 mt-lg-0">
                <div className="hero-content">
                  <h1 className="hero-title">
                    Révolutionnez vos
                    <br />
                    <span className="gradient-text">Tests QA</span>
                    <br />
                    avec l&apos;Intelligence Artificielle
                  </h1>
                  <p className="hero-subtitle">
                    QA-ScenarioHub est la plateforme collaborative ultime pour créer, gérer et partager vos scénarios
                    de test manuels avec l&apos;aide d&apos;un assistant intelligent. Optimisez votre productivité et
                    améliorez la qualité de vos tests.
                  </p>
                  <div className="hero-buttons">
                    {user ? (
                      <Link to="/dashboard" className="btn btn-hero-primary btn-hero btn-dark">
                        <i className="fas fa-tachometer-alt me-2" />
                        Accéder au Tableau de Bord
                      </Link>
                    ) : (
                      <Link to="/register" className="btn btn-hero-primary btn-hero btn-dark">
                        <i className="fas fa-rocket me-2" />
                        Commencer Gratuitement
                      </Link>
                    )}
                    <a href="#features" className="btn btn-hero-outline btn-hero">
                      <i className="fas fa-play-circle me-2" />
                      Découvrir les fonctionnalités
                    </a>
                  </div>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="hero-visual">
                  <div className="hero-card">
                    <div className="card-header">
                      <div className="card-dots">
                        <span />
                        <span />
                        <span />
                      </div>
                      <span className="card-title">Assistant QA Intelligent</span>
                    </div>
                    <div className="card-content">
                      <div className="chat-message bot">
                        <div className="message-avatar">
                          <i className="fas fa-robot" />
                        </div>
                        <div className="message-content">
                          🚀 Génération automatique de 15 scénarios de test pour la fonction &quot;Connexion
                          utilisateur&quot; avec tests de sécurité intégrés
                        </div>
                      </div>
                      <div className="chat-message user">
                        <div className="message-content">
                          Ajouter des tests de performance et d&apos;accessibilité
                        </div>
                      </div>
                      <div className="chat-message bot">
                        <div className="message-avatar">
                          <i className="fas fa-robot" />
                        </div>
                        <div className="message-content">
                          ✅ Tests de charge ajoutés (100+ utilisateurs)
                          <br />
                          ✅ Tests d&apos;accessibilité WCAG 2.1
                          <br />
                          ✅ Tests de compatibilité navigateurs
                          <br />
                          📊 Prêt à exporter en PDF/Excel
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="features-section">
          <div className="container">
            <div className="row">
              <div className="col-lg-12 text-center mb-5">
                <h2 className="section-title">
                  <span className="gradient-text">Fonctionnalités</span> Avancées
                </h2>
                <p className="section-subtitle">
                  Découvrez les outils qui transformeront votre approche des tests QA
                </p>
              </div>
            </div>
            <div className="row g-4">
              {[
                {
                  icon: 'fa-robot',
                  title: 'Assistant Intelligent',
                  desc: 'Génération automatique de scénarios de test à partir d\'objectifs fonctionnels simples',
                  badge: 'IA Avancée',
                  badgeIcon: 'fa-star',
                },
                {
                  icon: 'fa-users',
                  title: 'Collaboration',
                  desc: 'Travaillez en équipe sur vos campagnes de test avec un historique complet',
                  badge: 'Équipe',
                  badgeIcon: 'fa-heart',
                },
                {
                  icon: 'fa-chart-line',
                  title: 'Rapports Avancés',
                  desc: 'Exportez vos cas de test en PDF ou Excel avec des statistiques détaillées',
                  badge: 'Pro',
                  badgeIcon: 'fa-trophy',
                },
                {
                  icon: 'fa-shield-alt',
                  title: 'Tests de Sécurité',
                  desc: 'Suggestions automatiques pour les tests de sécurité et validations',
                  badge: 'Sécurisé',
                  badgeIcon: 'fa-shield-alt',
                },
                {
                  icon: 'fa-project-diagram',
                  title: 'Gestion de Projets',
                  desc: 'Organisez vos tests par projet et module fonctionnel',
                  badge: 'Organisé',
                  badgeIcon: 'fa-cogs',
                },
                {
                  icon: 'fa-graduation-cap',
                  title: 'Approche Pédagogique',
                  desc: 'Parfait pour les testeurs débutants avec des suggestions intelligentes',
                  badge: 'Éducatif',
                  badgeIcon: 'fa-lightbulb',
                },
              ].map((f) => (
                <div key={f.title} className="col-6 col-12 col-lg-4 col-sm-6">
                  <div className="feature-card">
                    <div className="feature-icon">
                      <i className={`fas ${f.icon}`} />
                    </div>
                    <h3 className="feature-title">{f.title}</h3>
                    <p className="feature-description">{f.desc}</p>
                    <div className="feature-highlight">
                      <i className={`fas ${f.badgeIcon}`} />
                      <span>{f.badge}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="stats" className="stats-section">
          <div className="container">
            <div className="row">
              <div className="col-lg-12 text-center mb-5">
                <h2 className="section-title">
                  QA-ScenarioHub en <span className="gradient-text">Chiffres</span>
                </h2>
                <p className="section-subtitle">Rejoignez la communauté grandissante des testeurs QA</p>
              </div>
            </div>
            <div className="row g-4">
              <div className="col-6 col-lg-3 col-md-6">
                <div className="stat-card">
                  <div className="stat-icon">
                    <i className="fas fa-vial" />
                  </div>
                  <div className="stat-number" data-target="100">
                    0
                  </div>
                  <div className="stat-label">Scénarios générés</div>
                </div>
              </div>
              <div className="col-6 col-lg-3 col-md-6">
                <div className="stat-card">
                  <div className="stat-icon">
                    <i className="fas fa-users" />
                  </div>
                  <div className="stat-number" data-target="20">
                    0
                  </div>
                  <div className="stat-label">Équipes actives</div>
                </div>
              </div>
              <div className="col-6 col-lg-3 col-md-6">
                <div className="stat-card">
                  <div className="stat-icon">
                    <i className="fas fa-heart" />
                  </div>
                  <div className="stat-number" data-target="99">
                    0
                  </div>
                  <div className="stat-label">Satisfaction client</div>
                </div>
              </div>
              <div className="col-6 col-lg-3 col-md-6">
                <div className="stat-card">
                  <div className="stat-icon">
                    <i className="fas fa-clock" />
                  </div>
                  <div className="stat-number">24/7</div>
                  <div className="stat-label">Support disponible</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="about-section">
          <div className="container">
            <div className="row align-items-center">
              <div className="col-lg-6">
                <div className="about-content">
                  <h2 className="section-title">
                    Pourquoi choisir <span className="gradient-text">QA-ScenarioHub</span> ?
                  </h2>
                  <p className="about-text">
                    QA-ScenarioHub est une plateforme que j&apos;ai conçue en tant qu&apos;étudiante en informatique,
                    spécialement pensée pour les testeurs. Étant moi-même sensibilisée aux enjeux du test logiciel, je
                    comprends les défis quotidiens auxquels vous êtes confrontés : la création de scénarios de test
                    exhaustifs, la collaboration en équipe et l&apos;optimisation du temps de test.
                  </p>
                  <div className="about-features">
                    {[
                      'Interface intuitive et moderne',
                      'IA intégrée pour la génération automatique',
                      'Collaboration en temps réel',
                      'Export PDF/Excel avancé',
                    ].map((text) => (
                      <div key={text} className="about-feature">
                        <i className="fas fa-check-circle" />
                        <span>{text}</span>
                      </div>
                    ))}
                  </div>
                   <div className="about-buttons">
                    {user ? (
                      <Link to="/dashboard" className="btn btn-hero-primary btn-hero btn-dark">
                        <i className="fas fa-tachometer-alt me-2" />
                        Accéder au Tableau de Bord
                      </Link>
                    ) : (
                      <Link to="/register" className="btn btn-hero-primary btn-hero btn-dark">
                        <i className="fas fa-rocket me-2" />
                        Commencer maintenant
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="about-visual">
                  <div className="about-card">
                    <div className="about-card-header">
                      <h4>Exemple de Scénario</h4>
                    </div>
                    <div className="about-card-content">
                      <div className="scenario-item">
                        <div className="scenario-icon">
                          <i className="fas fa-user-check" />
                        </div>
                        <div className="scenario-content">
                          <h5>Connexion utilisateur</h5>
                          <p>Tester la connexion avec différents cas d&apos;usage</p>
                        </div>
                      </div>
                      <div className="scenario-steps">
                        {[
                          'Email valide + mot de passe correct',
                          'Email invalide',
                          'Champs vides',
                        ].map((text, i) => (
                          <div key={text} className="step">
                            <span className="step-number">{i + 1}</span>
                            <span className="step-text">{text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="contact-section">
          <div className="container">
            <div className="row">
              <div className="col-lg-12 text-center">
                <h2 className="section-title">
                  Prêt à <span className="gradient-text">commencer</span> ?
                </h2>
                <p className="section-subtitle">
                  Rejoignez des milliers de testeurs qui ont déjà adopté QA-ScenarioHub
                </p>
                <div className="contact-buttons">
                  {user ? (
                    <Link to="/dashboard" className="btn btn-hero-primary btn-hero btn-dark">
                      <i className="fas fa-tachometer-alt me-2" />
                      Accéder au Tableau de Bord
                    </Link>
                  ) : (
                    <>
                      <Link to="/register" className="btn btn-hero-primary btn-hero btn-dark">
                        <i className="fas fa-rocket me-2" />
                        Inscription Gratuite
                      </Link>
                      <Link to="/login" className="btn btn-hero-outline btn-hero btn-dark">
                        <i className="fas fa-sign-in-alt me-2" />
                        Se connecter
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="footer-section py-5 text-white">
        <div className="container">
          <div className="row">
            <div className="col-lg-4 mb-4">
              <div className="footer-brand">
                <i className="fas fa-vial text-primary me-2" />
                <span className="fw-bold">QA-ScenarioHub</span>
              </div>
              <p>La plateforme collaborative pour révolutionner vos tests QA.</p>
            </div>
            <div className="col-lg-4 mb-4">
              <h5 className="fw-bold mb-3">Liens rapides</h5>
              <ul className="list-unstyled">
                <li>
                  <a href="#features" className="text-light text-decoration-none">
                    Fonctionnalités
                  </a>
                </li>
                <li>
                  <a href="#about" className="text-light text-decoration-none">
                    À propos
                  </a>
                </li>
                {user ? (
                  <li>
                    <Link to="/dashboard" className="text-light text-decoration-none">
                      Tableau de bord
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="text-light text-decoration-none">
                        Connexion
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className="text-light text-decoration-none">
                        Inscription
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
            <div className="col-lg-4 mb-4">
              <h5 className="fw-bold mb-3">Contact</h5>
              <p>
                <i className="fas fa-envelope me-2" />
                contact@qa-scenariohub.com
              </p>
              <p>
                <i className="fas fa-phone me-2" />
                +212 000 000 000
              </p>
            </div>
          </div>
          <hr className="footer-divider" />
          <div className="row">
            <div className="col-md-6">
              <p>&copy; 2025 QA-ScenarioHub. Tous droits réservés.</p>
            </div>
            <div className="col-md-6 text-md-end">
              <p>Développé avec ❤️ pour la communauté QA</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
