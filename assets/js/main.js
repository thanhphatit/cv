/*==================== SHOW MENU ====================*/
const showMenu = (toggleId, navId) => {
  const toggle = document.getElementById(toggleId),
    nav = document.getElementById(navId)

  // Validate that variables exist
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      // We add the show-menu class to the div tag with the nav__menu class
      nav.classList.toggle('show-menu')
    })
  }
}
showMenu('nav-toggle', 'nav-menu')

/*==================== REMOVE MENU MOBILE ====================*/

const navLink = document.querySelectorAll('.nav__link')

function linkAction() {
  const navMenu = document.getElementById('nav-menu')
  // When we click on each nav__link, we remove the show-menu class
  navMenu.classList.remove('show-menu')
}
navLink.forEach((n) =>
  n.addEventListener('click', linkAction)
)

/*==================== SCROLL SECTIONS ACTIVE LINK ====================*/
const sections = document.querySelectorAll('section[id]')

function scrollActive() {
  const scrollY = window.scrollY

  sections.forEach((current) => {
    const sectionHeight = current.offsetHeight
    const sectionTop = current.offsetTop - 50
    const sectionId = current.getAttribute('id')
    const navItem = document.querySelector('.nav__menu a[href*=' + sectionId + ']')

    if (!navItem) return

    if (
      scrollY > sectionTop &&
      scrollY <= sectionTop + sectionHeight
    ) {
      navItem.classList.add('active-link')
    } else {
      navItem.classList.remove('active-link')
    }
  })
}
window.addEventListener('scroll', scrollActive)

/*==================== SHOW SCROLL TOP ====================*/

function scrollTop() {
  const scrollTopEl = document.getElementById('scroll-top')
  if (!scrollTopEl) return
  if (window.scrollY >= 200)
    scrollTopEl.classList.add('show-scroll')
  else scrollTopEl.classList.remove('show-scroll')
}
window.addEventListener('scroll', scrollTop)

/*==================== DARK LIGHT THEME ====================*/

const themeButton = document.getElementById('theme-button')
const darkTheme = 'dark-theme'
const iconTheme = 'bx-sun'

// Previously selected topic (if user selected)
const selectedTheme = localStorage.getItem('selected-theme')
const selectedIcon = localStorage.getItem('selected-icon')

// We obtain the current theme that the interface has by validating the dark-theme class
const getCurrentTheme = () =>
  document.body.classList.contains(darkTheme)
    ? 'dark'
    : 'light'
const getCurrentIcon = () =>
  themeButton && themeButton.classList.contains(iconTheme)
    ? 'bx-moon'
    : 'bx-sun'

// We validate if the user previously chose a topic
if (selectedTheme && themeButton) {
  document.body.classList[
    selectedTheme === 'dark' ? 'add' : 'remove'
  ](darkTheme)
  themeButton.classList[
    selectedIcon === 'bx-moon' ? 'add' : 'remove'
  ](iconTheme)
}

// Activate / deactivate the theme manually with the button
if (themeButton) {
  themeButton.addEventListener('click', () => {
    // Add or remove the dark / icon theme
    document.body.classList.toggle(darkTheme)
    themeButton.classList.toggle(iconTheme)
    // We save the theme and the current icon that the user chose
    localStorage.setItem('selected-theme', getCurrentTheme())
    localStorage.setItem('selected-icon', getCurrentIcon())
  })
}

/*==================== REDUCE THE SIZE AND PRINT ON AN A4 SHEET ====================*/

function scaleCV(mode) {
  document.body.classList.add('scale-cv')
  if (mode === 'paged') {
    document.body.classList.add('scale-cv--paged')
  }
}

/*==================== REMOVE THE SIZE WHEN THE CV IS DOWNLOADED ====================*/

function removeScale() {
  document.body.classList.remove('scale-cv', 'scale-cv--paged')
}

/*==================== GENERATE PDF ====================*/
let areaCV = document.getElementById('area-cv')
let resumeButton = document.getElementById('resume-button')
let resumeButtonMobile = document.getElementById('resume-button-mobile')
let pdfModal = document.getElementById('pdf-modal')
let isGeneratingPdf = false

function buildPdfOptions(mode, width, height) {
  if (mode === 'paged') {
    return {
      margin: [18, 0],
      filename: 'CVThanhPhatIT-A4.pdf',
      image: { type: 'jpeg', quality: 0.9 },
      html2canvas: {
        scale: 1.4,
        useCORS: true,
        scrollX: 0,
        scrollY: 0,
        windowWidth: Math.max(window.innerWidth, 1024),
      },
      jsPDF: {
        unit: 'px',
        format: [794, 1123],
        orientation: 'portrait',
        compress: true,
        hotfixes: ['px_scaling'],
      },
      pagebreak: {
        mode: ['css'],
        avoid: [
          '.home',
          '.social',
          '.profile',
          '.skills',
          '.languages',
          '.interests',
          '.education__content',
          '.experience__content',
          '.certificate__content',
          '.freelancer__content',
          '.references',
        ],
      },
    }
  }

  return {
    margin: 0,
    filename: 'CVThanhPhatIT.pdf',
    image: { type: 'jpeg', quality: 0.88 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(window.innerWidth, 1024),
    },
    jsPDF: {
      unit: 'px',
      format: [width, height + 1],
      orientation: height >= width ? 'portrait' : 'landscape',
      compress: true,
      hotfixes: ['px_scaling'],
    },
    pagebreak: { mode: [] },
  }
}

function generateResume(mode = 'single') {
  if (isGeneratingPdf) return
  isGeneratingPdf = true

  const wasDarkTheme = document.body.classList.contains(darkTheme)
  if (wasDarkTheme) {
    document.body.classList.remove(darkTheme)
  }

  scaleCV(mode)

  const cleanup = () => {
    removeScale()
    if (wasDarkTheme) {
      document.body.classList.add(darkTheme)
    }
    isGeneratingPdf = false
  }

  requestAnimationFrame(() => {
    const rect = areaCV.getBoundingClientRect()
    const width = Math.ceil(rect.width)
    const height = Math.ceil(Math.max(areaCV.scrollHeight, rect.height))
    const pdfOptions = buildPdfOptions(mode, width, height)

    html2pdf()
      .set(pdfOptions)
      .from(areaCV)
      .save()
      .then(cleanup)
      .catch((err) => {
        console.error('PDF generation failed:', err)
        cleanup()
      })
  })
}

function openPdfModal() {
  if (isGeneratingPdf || !pdfModal) return
  pdfModal.hidden = false
}

function closePdfModal() {
  if (!pdfModal) return
  pdfModal.hidden = true
}

if (resumeButton) {
  resumeButton.addEventListener('click', () => {
    if (pdfModal) openPdfModal()
    else generateResume('single')
  })
}

if (resumeButtonMobile) {
  resumeButtonMobile.addEventListener('click', (e) => {
    e.preventDefault()
    if (pdfModal) openPdfModal()
    else generateResume('single')
  })
}

if (pdfModal) {
  pdfModal.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closePdfModal)
  })

  pdfModal.querySelectorAll('[data-pdf-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-pdf-mode')
      closePdfModal()
      generateResume(mode)
    })
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pdfModal.hidden) {
      closePdfModal()
    }
  })
}
