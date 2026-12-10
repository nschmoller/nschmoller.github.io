"use strict";

document.addEventListener("DOMContentLoaded", function() {
  // Keep the footer copyright year current
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  var mainNav = document.body.querySelector("#mainNav");

  var updateNavShrink = function() {
    if (!mainNav) {
      return;
    }
    if (window.scrollY > 100) {
      mainNav.classList.add("site-nav--shrink");
      document.body.classList.add("nav-scrolled");
    } else {
      mainNav.classList.remove("site-nav--shrink");
      document.body.classList.remove("nav-scrolled");
    }
  };

  updateNavShrink();
  document.addEventListener("scroll", updateNavShrink);

  var scrollTriggers = Array.prototype.slice.call(
    document.querySelectorAll('a.js-scroll-trigger[href^="#"]:not([href="#"])')
  );

  scrollTriggers.forEach(function(link) {
    link.addEventListener("click", function(event) {
      var target = document.querySelector(link.getAttribute("href"));
      if (!target) {
        return;
      }
      event.preventDefault();
      var targetPosition = target.getBoundingClientRect().top + window.pageYOffset - 54;
      window.scrollTo({
        top: targetPosition,
        behavior: "smooth"
      });
    });
  });

  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll("#navbarResponsive .site-nav__link.js-scroll-trigger")
  );

  var sectionIds = navLinks
    .map(function(link) {
      return link.getAttribute("href");
    })
    .filter(function(href) {
      return href && href.startsWith("#") && href.length > 1;
    });

  var sections = sectionIds
    .map(function(id) {
      return document.querySelector(id);
    })
    .filter(Boolean);

  var setActiveLink = function(activeId) {
    navLinks.forEach(function(link) {
      var linkId = link.getAttribute("href");
      if (linkId === activeId) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });
  };

  var updateActiveFromSections = function() {
    var offset = 60;
    var activeSection = sections[0];

    sections.forEach(function(section) {
      var top = section.getBoundingClientRect().top - offset;
      if (top <= 0) {
        activeSection = section;
      }
    });

    if (activeSection) {
      setActiveLink("#" + activeSection.id);
    }
  };

  if (sections.length) {
    var observer = new IntersectionObserver(
      function() {
        updateActiveFromSections();
      },
      {
        rootMargin: "-56px 0px -60%",
        threshold: 0
      }
    );

    sections.forEach(function(section) {
      observer.observe(section);
    });
  }

  // Mobile menu: the button folds the links open and shut (see .site-nav__menu in _navbar.scss).
  var menuToggle = document.body.querySelector(".site-nav__toggle");
  var menu = document.body.querySelector("#navbarResponsive");

  var setMenuOpen = function(open) {
    if (!menuToggle || !menu) {
      return;
    }
    menu.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
  };

  if (menuToggle && menu) {
    menuToggle.addEventListener("click", function() {
      setMenuOpen(!menu.classList.contains("is-open"));
    });
    menu.querySelectorAll("a").forEach(function(link) {
      link.addEventListener("click", function() {
        setMenuOpen(false);
      });
    });
    document.addEventListener("keydown", function(event) {
      if (event.key === "Escape" && menu.classList.contains("is-open")) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
    // From 992px the links are always visible; don't come back to an open menu.
    window.matchMedia("(min-width: 992px)").addEventListener("change", function(event) {
      if (event.matches) {
        setMenuOpen(false);
      }
    });
  }

  window.addEventListener("load", function() {
    if (sections.length) {
      updateActiveFromSections();
    }
  });
});
