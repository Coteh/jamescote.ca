# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Sticky bar on mobile that appears when scrolling past the header, with a hamburger button that opens a fullscreen hamburger menu
- Sticky bar on desktop that appears when scrolling past the header, with links to each section

### Changed

- Update copyright year in footer
- Darken the whole background on mobile, including the gaps above and below the content
- Shift background on mobile so that the CN Tower isn't cut off

### Fixed

- Invalid markup in footer
- Background not reaching the bottom of the screen, and stretching while scrolling, on mobile Safari

## [1.1.0] - 2024-01-14

### Added

- Have status/menu bar be coloured black on mobile devices (59e1c9e)
- Basic Sentry error reporting (f2fb257)

### Changed

- Have Resume, LinkedIn, GitHub, and email links open in a new window/tab (def5870)
- Disable scrollbar on page if resume preview is opened (81ed286)
- Hide lo-fi background element upon page load if JS is disabled (38942a5)
- Have all external links open in new window/tab (fa39ccb)

### Fixed

- Clicking on resume forcing navigation to homepage (#17)
- Projects pane not accessible if JS is disabled (4cac3c4)

## [1.0.0] - 2021-08-30

Initial Release

[unreleased]: https://github.com/Coteh/jamescote.ca/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/Coteh/jamescote.ca/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Coteh/jamescote.ca/releases/tag/v1.0.0
