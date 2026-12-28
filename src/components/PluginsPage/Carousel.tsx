import React, { useState, useEffect } from "react";
import stylesPlugin from "./styles.module.css";
import { fetchPluginInfo } from "./pluginInfo";
import Link from "@docusaurus/Link";

interface FeaturedItem {
  href?: string;
  imageSrc?: string;
  imageAlt?: string;
  logoURL?: string;
  displayName?: string;
  name?: string;
  featDescription?: string;
  githubURL?: string;
  isFeatured?: boolean;
}

const ROTATION_INTERVAL = 3000;

export function Carousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [items, setItems] = useState<FeaturedItem[]>([]);
  const [isRotationPaused, setIsRotationPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Load featured plugins.
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { featuredPlugins } = await fetchPluginInfo();

        if (!mounted) return;

        if (Array.isArray(featuredPlugins)) {
          setItems(featuredPlugins);
        } else {
          console.warn("fetchPluginInfo returned non-array:", featuredPlugins);
          setItems([]);
        }
      } catch (error) {
        console.error("Failed to load plugins:", error);

        if (mounted) {
          setItems([]);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Disable automatic rotation by default when reduced motion is preferred.
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleMotionPreference = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsRotationPaused(true);
      }
    };

    if (mediaQuery.matches) {
      setIsRotationPaused(true);
    }

    mediaQuery.addEventListener("change", handleMotionPreference);

    return () => {
      mediaQuery.removeEventListener("change", handleMotionPreference);
    };
  }, []);

  useEffect(() => {
    if (items.length < 2 || isRotationPaused || isHovered || isFocused) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((currentIndex) => (currentIndex + 1) % items.length);
    }, ROTATION_INTERVAL);

    return () => window.clearInterval(interval);
  }, [items.length, isRotationPaused, isHovered, isFocused]);

  if (items.length === 0) {
    return <div>Loading...</div>;
  }

  const activePlugin = items[activeIndex];

  return (
    <section className={stylesPlugin.pluginHero}>
      <header style={{ textAlign: "center", padding: "4rem 1rem 2rem 1rem" }}>
        <h1>Headlamp Plugins</h1>
      </header>

      <section className={stylesPlugin.section}>
        <p>
          Headlamp plugins are designed to help you personalize and extend your
          Kubernetes UI. Add new features, monitor cluster resources, and
          integrate external tools to streamline your workflow. A lot of plugins
          are for CNCF Kubernetes extensions. See the{" "}
          <Link to="/docs/latest/development/plugins/getting-started">
            Plugins Development Documentation
          </Link>{" "}
          to get started developing plugins, or the{" "}
          <Link to="/docs/latest/installation/desktop/plugins-install-desktop">
            Using Plugins Documentation
          </Link>
          . See below for what plugins are available.
        </p>
      </section>

      <section
        aria-label="Featured plugins carousel"
        aria-roledescription="carousel"
        className={stylesPlugin.wrap}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocusCapture={() => setIsFocused(true)}
        onBlurCapture={(event) => {
          const nextTarget = event.relatedTarget as Node | null;

          if (!event.currentTarget.contains(nextTarget)) {
            setIsFocused(false);
          }
        }}
      >
        <h2 className={stylesPlugin.carouselTitle}>
          Featured Plugins
        </h2>

        <div className={stylesPlugin.carouselContainer}>
          <article
            key={activePlugin.name}
            className={stylesPlugin.featureCard}
            aria-roledescription="slide"
            aria-label={`${activeIndex + 1} of ${items.length}: ${
              activePlugin.displayName || activePlugin.name
            }`}
            aria-labelledby={`${activePlugin.name}-title`}
            aria-describedby={`${activePlugin.name}-desc`}
          >
            <div>
              <a
                href={activePlugin.href}
                className={stylesPlugin.cardLink}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={"/" + activePlugin.imageSrc}
                  alt={activePlugin.imageAlt}
                  className={stylesPlugin.cardImage}
                  loading="lazy"
                />
              </a>
            </div>

            <div className={stylesPlugin.featureCardBody}>
              <h3
                id={`${activePlugin.name}-title`}
                className={stylesPlugin.cardTitle}
              >
                {activePlugin.logoURL && (
                  <img
                    src={activePlugin.logoURL}
                    alt={`${activePlugin.displayName} logo`}
                    style={{
                      width: "2rem",
                      height: "2rem",
                      objectFit: "contain",
                      verticalAlign: "middle",
                      marginRight: "0.5rem",
                    }}
                  />
                )}

                <div>
                  <a
                    href={activePlugin.href}
                    className={stylesPlugin.cardLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {activePlugin.displayName || activePlugin.name}
                  </a>
                </div>
              </h3>

              <p
                id={`${activePlugin.name}-desc`}
                className={stylesPlugin.featureCardDescription}
              >
                {activePlugin.featDescription}
              </p>

              <div className={stylesPlugin.cardFooter}>
                <div className={stylesPlugin.cardActions}>
                  <a
                    href={activePlugin.githubURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={stylesPlugin.primaryLink}
                  >
                    View on GitHub
                  </a>
                </div>
              </div>
            </div>
          </article>
        </div>

        <div
          className={stylesPlugin.cardTracker}
          role="group"
          aria-label="Choose a featured plugin"
        >
          {items.map((item, idx) => (
            <button
              key={item.name || idx}
              type="button"
              className={
                idx === activeIndex
                  ? stylesPlugin.trackerCircleActive
                  : stylesPlugin.trackerCircle
              }
              aria-label={`Show ${item.displayName || item.name}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              onClick={() => setActiveIndex(idx)}
              style={{
                padding: 0,
                cursor: "pointer",
              }}
            />
          ))}
        </div>
      </section>
    </section>
  );
}
