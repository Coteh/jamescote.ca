/********************************
  Variables
*********************************/

let resumeElementLoaded = false;
let osInstance = null;
let mobileMenuOpen = false;
let pendingPaneSwitch = 0;

/********************************
  Functions
*********************************/

// Function to change background size "cover" to
// either "100vw auto" (100 percent of viewport
// width and automatic height)
// or "auto 100vh" (automatic width and 100
// percent of viewport height).
// Adapted from StackOverflow post written by Perttu https://stackoverflow.com/a/48705670
// Access Date: May 13, 2020
fixBackgroundSizeCover = function (event) {
  var bgImageWidth = 5142,
    bgImageHeight = 3428,
    bgImageRatio = bgImageWidth / bgImageHeight,
    windowSizeRatio = window.innerWidth / window.innerHeight;

  var bgWraps = document.getElementsByClassName('background_wrap');
  if (bgImageRatio > windowSizeRatio) {
    bgWraps[0].style.backgroundSize = 'auto 100vh';
    bgWraps[1].style.backgroundSize = 'auto 100vh';
  } else {
    bgWraps[0].style.backgroundSize = '100vw auto';
    bgWraps[1].style.backgroundSize = '100vw auto';
  }
};

const isMobile = () => 'ontouchstart' in document.documentElement;

showLightbox = function() {
  document.querySelector(".lightbox").classList.add("show");
};

hideLightbox = function() {
  document.querySelector(".lightbox").classList.remove("show");
  if (osInstance) {
    osInstance.options({
      overflow: {
        y: "scroll"
      }
    }, true);
  }
  document.body.style.overflow = "";
};

showResumePdf = function(clickSource) {
  if (isMobile()) {
    window.open("/resume.pdf", "_blank");
  } else {
    showLightbox();
    if (!resumeElementLoaded) {
      const innerHTML = $(".lightbox").html();
      // Dynamically load resume preview element so that resume pdf only loads when it's actually opened
      // and to also fix an error message that comes up on Firefox after opening print preview due to Firefox's built-in pdf.js still loading pdf
      $(".lightbox").load("resume.html", () => {
        $(".lightbox").append(innerHTML);
        // Prevent lightbox close from forcing navigation to homepage if on another page (e.g. projects)
        document.querySelector(".lightbox > .close").addEventListener("click", (e) => {
          e.preventDefault();
        });
        resumeElementLoaded = true;
      });
    }
    if (osInstance) {
      osInstance.options({
        overflow: {
          y: "hidden"
        }
      }, true);
    }
    document.body.style.overflow = "hidden";
  }
  gtag('event', 'Opened Resume', {
    event_label: clickSource,
  });
};

const scrollToTop = function(smooth) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
};

// Show the sticky bars once the header menu has scrolled out of view
// (the mobile one also stays up while the mobile menu is open)
function updateStickyBars() {
  const headerMenu = document.querySelector(".main-menu");
  const scrolled = headerMenu.getBoundingClientRect().bottom < 0;
  document.querySelector(".desktop-bar").classList.toggle("visible", scrolled);
  document.querySelector(".mobile-bar").classList.toggle("visible", mobileMenuOpen || scrolled);
}

function setMobileMenuOpen(open) {
  mobileMenuOpen = open;
  const toggle = document.querySelector(".mobile-bar-toggle");
  document.querySelector(".mobile-bar").classList.toggle("open", open);
  document.querySelector(".mobile-menu").classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  // Prevent the page behind the menu from scrolling while it's open
  document.documentElement.style.overflow = open ? "hidden" : "";
  updateStickyBars();
}

// Let the page go back to its natural height after it was held in place for a pane switch
function releasePageHeight() {
  document.body.style.minHeight = "";
  if (osInstance) {
    // Have OverlayScrollbars re-measure the page, otherwise it can be left thinking the page isn't scrollable
    osInstance.update(true);
  }
}

// Smooth scroll to the top of the page, switching to the pane at the given hash halfway through the scroll.
// The page height is held in place until the scroll is done, otherwise switching to a pane that's too short
// to be scrollable would cut the scroll short and jump straight to the top.
function switchPaneWhileScrollingToTop(hash) {
  const switchId = ++pendingPaneSwitch;
  const startY = window.scrollY;
  const startTime = performance.now();
  const maxWaitMs = 2000;
  // How long the scroll position can go unchanged before the scroll is considered to have been interrupted
  const stallMs = 250;
  const userScrollEvents = ["wheel", "touchstart", "keydown"];
  let switched = false;
  let finished = false;
  let lastY = startY;
  let lastMoveTime = startTime;
  const switchPane = () => {
    if (!switched) {
      // Update the URL hash, then switch panes manually since pushState doesn't fire hashchange
      history.pushState(null, "", hash);
      switchToActivePane(true);
      switched = true;
    }
  };
  const stopListening = () => {
    userScrollEvents.forEach(type => window.removeEventListener(type, onUserScroll, true));
  };
  // Finish straight away, so that the page is never left sitting partway down the held height
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    stopListening();
    if (switchId !== pendingPaneSwitch) {
      // Another pane was selected in the meantime
      return;
    }
    switchPane();
    releasePageHeight();
    if (window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
  };
  // The user scrolling themselves interrupts the smooth scroll, which would otherwise never reach the top
  const onUserScroll = (e) => {
    if (e.type !== "keydown" || e.key !== "Escape") {
      finish();
    }
  };
  userScrollEvents.forEach(type => window.addEventListener(type, onUserScroll, { capture: true, passive: true }));
  document.body.style.minHeight = document.body.offsetHeight + "px";
  scrollToTop(true);
  const step = () => {
    if (finished) {
      return;
    }
    if (switchId !== pendingPaneSwitch) {
      // Another pane was selected in the meantime
      finished = true;
      stopListening();
      return;
    }
    const now = performance.now();
    if (window.scrollY !== lastY) {
      lastY = window.scrollY;
      lastMoveTime = now;
    }
    const interrupted = now - lastMoveTime > stallMs || now - startTime > maxWaitMs;
    if (window.scrollY <= 0 || interrupted) {
      finish();
      return;
    }
    if (window.scrollY <= startY / 2) {
      switchPane();
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function switchToActivePane(keepScrollPosition) {
  // First hide all content regions, then show the content-region specified in the URL hash 
  // (or if no hash URL is found, default to first menu item)
  $('.content-region').addClass('hide');
  $('.content-region').removeClass('show');
  
  // Remove any active classes on the main-menu
  $('.main-menu a, .mobile-menu a, .desktop-bar a').removeClass('active');
  var region = location.hash.toString() || $('.main-menu a:first').attr('href');
  
  // Now show the region specified in the URL hash
  $(region).addClass('show');
  $(region).removeClass('hide');
  
  // Highlight the menu link associated with this region by adding the .active CSS class
  $('.main-menu a[href="'+ region +'"], .mobile-menu a[href="'+ region +'"], .desktop-bar a[href="'+ region +'"]').addClass('active'); 

  // Show the name of the active region in the mobile sticky bar, and close the mobile menu if it was open
  $('.mobile-bar-label').text($('.main-menu a.active').text());
  setMobileMenuOpen(false);

  // Have OverlayScrollbars re-measure the page now that a different pane is showing,
  // otherwise it can be left thinking the page isn't scrollable
  if (osInstance) {
    osInstance.update(true);
  }

  // Scroll to top of page (unless a smooth scroll to the top is already in progress)
  if (!keepScrollPosition) {
    setTimeout(function () {
      window.scrollTo(0, 0);
    }, 1);
  }

  // For sections with "dynamic" class: Use AJAX to load the contents of an external file into the div based on URL fragment
  // This will extract the region name from URL hash, and then load [region].html into the section div
  var region = location.hash.toString() || '#first';
  if ($(region).hasClass('dynamic') && !$(region).hasClass('loaded')) {
    $(region).load(region.slice(1) + '.html');
    $(region).addClass('loaded');
  }
}

/********************************
  Stuff to run once page loads
*********************************/

document.addEventListener("DOMContentLoaded", () => {
  // Display the pane based on current URL #fragment, or the first pane if there's no fragment
  switchToActivePane();

  // Listen for URL #fragment change to hide/show different parts of the page
  // https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#Linking_to_an_element_on_the_same_page
  $(window).on('hashchange', function(){
    // A pane switch in progress from the desktop sticky bar is superseded by this one
    pendingPaneSwitch++;
    releasePageHeight();
    switchToActivePane();
  });

  // If JS is enabled, then allow for dynamic resume preview without also downloading the resume by preventing link from opening resume pdf
  document.querySelectorAll(".resume-link").forEach(elem => {
    elem.addEventListener("click", (e) => {
      e.preventDefault();
    });
  });

  $('#hifi_fake').one('load', function() {
    $('#lofi_wrap').css('opacity', '0');
  }).each(function() {
    if (this.complete) {
      $(this).trigger('load');
    }
  });

  // Execute the fix function once upon load
  fixBackgroundSizeCover();

  // Execute the fix function everytime on window resize
  window.addEventListener('resize', fixBackgroundSizeCover);

  // Exit resume preview by pressing Esc key
  window.addEventListener('keydown', (e) => {
    if (e.key === "Escape") {
      hideLightbox();
      setMobileMenuOpen(false);
    }
  });

  // Mobile sticky bar and menu
  document.querySelector(".mobile-bar-toggle").addEventListener("click", () => {
    setMobileMenuOpen(!mobileMenuOpen);
  });
  document.querySelectorAll(".mobile-menu a").forEach(elem => {
    elem.addEventListener("click", () => {
      // Selecting the pane that's already active doesn't fire hashchange, so scroll back to the top here
      if (elem.classList.contains("active")) {
        window.scrollTo(0, 0);
      }
      setMobileMenuOpen(false);
    });
  });
  // Tapping the region name in the sticky bar scrolls back to the top of the page
  document.querySelector(".mobile-bar-label").addEventListener("click", () => {
    scrollToTop(true);
  });
  // Desktop sticky bar: selecting a pane smooth scrolls back to the top of the page, switching to it partway through
  document.querySelectorAll('.desktop-bar a[href^="#"]').forEach(elem => {
    elem.addEventListener("click", (e) => {
      // Prevent the browser from jumping straight to the pane's anchor, which would cut the smooth scroll short
      e.preventDefault();
      if (elem.classList.contains("active")) {
        scrollToTop(true);
      } else {
        switchPaneWhileScrollingToTop(elem.getAttribute("href"));
      }
    });
  });
  window.addEventListener("scroll", updateStickyBars, { capture: true, passive: true });
  // Close the mobile menu if the window grows past the mobile breakpoint
  window.matchMedia("(max-width: 600px)").addEventListener("change", (e) => {
    if (!e.matches) {
      setMobileMenuOpen(false);
    }
  });
  updateStickyBars();

  // Use overlay scrollbars from OverlayScrollbars plugin if on desktop
  if (!isMobile() && typeof OverlayScrollbarsGlobal !== "undefined") {
    var { 
      OverlayScrollbars 
    } = OverlayScrollbarsGlobal;
  
    osInstance = OverlayScrollbars(document.querySelector('body'), {});
  }
});
