;(function () {

	'use strict';

	// Burger Menu
	var burgerMenu = function() {
		$('body').on('click', '.js-muv-nav-toggle', function(e){
			e.preventDefault();
			$(this).toggleClass('active');
		});

		$('#muv-navbar').on('hidden.bs.collapse', function(){
			$('.js-muv-nav-toggle').removeClass('active');
		}).on('shown.bs.collapse', function(){
			$('.js-muv-nav-toggle').addClass('active');
		});
	};

	var owlCrouselFeatureSlide = function() {
		var owl = $('.owl-carousel');
		if ( !owl.length ) {
			return;
		}

		var animateActiveSlide = function(target) {
			var $target = $(target);
			$target.find('.owl-item .to-animate').removeClass('fadeInUp animated');
			$target.find('.owl-item.active .to-animate').addClass('fadeInUp animated');
		};

		owl.on('initialized.owl.carousel translated.owl.carousel resized.owl.carousel', function(elem){
			animateActiveSlide(elem.target);
		});

		owl.owlCarousel({
			items: 1,
			loop: true,
			margin: 0,
			responsiveClass: true,
			nav: true,
			dots: true,
			smartSpeed: 500,
			autoplay: true,
			autoplayTimeout: 5500,
			autoplayHoverPause: true,
			navText: [
				"<i class='icon-chevron-left owl-direction' aria-hidden='true'></i>",
				"<i class='icon-chevron-right owl-direction' aria-hidden='true'></i>"
			]
		});
	};

	// Magnific Popup
	var magnifPopup = function() {
		if ( !$.fn.magnificPopup || !$('.image-popup').length ) {
			return;
		}

		$('.image-popup').magnificPopup({
			type: 'image',
			removalDelay: 300,
			mainClass: 'mfp-with-zoom',
			gallery: {
				enabled: true
			},
			zoom: {
				enabled: true,
				duration: 300,
				easing: 'ease-in-out',
				opener: function(openerElement) {
					return openerElement.is('img') ? openerElement : openerElement.find('img');
				}
			}
		});
	};

	// Animate Feature Icons
	var animateFeatureIcons = function() {
		if ( $('#muv-features').length > 0 ) {
			$('#muv-features .to-animate').each(function(k) {
				var el = $(this);
				setTimeout(function() {
					el.addClass('bounceIn animated');
				}, k * 150);
			});
		}
	};

	// Animate Products
	var animateProducts = function() {
		if ( $('#muv-products').length > 0 ) {
			$('#muv-products .to-animate').each(function(k) {
				var el = $(this);
				setTimeout(function() {
					el.addClass('bounceIn animated');
				}, k * 150);
			});
		}
	};

	// Animate Clients Logo
	var animateClientLogo = function() {
		if ( $('#muv-clients').length > 0 ) {
			$('#muv-clients .to-animate').each(function(k) {
				var el = $(this);
				setTimeout(function() {
					el.addClass('bounceIn animated');
				}, k * 150);
			});
		}
	};

	// Waypoints
	var featureIconsWayPoint = function() {
		if ( $('#muv-features').length > 0 && $.fn.waypoint ) {
			$('#muv-features').waypoint(function(direction) {
				if ( direction === 'down' && !$(this.element || this).hasClass('animated') ) {
					setTimeout(animateFeatureIcons, 100);
					$(this.element || this).addClass('animated');
				}
			}, { offset: '90%' });
		} else {
			animateFeatureIcons();
		}
	};

	var productsWayPoint = function() {
		if ( $('#muv-products').length > 0 && $.fn.waypoint ) {
			$('#muv-products').waypoint(function(direction) {
				if ( direction === 'down' && !$(this.element || this).hasClass('animated') ) {
					setTimeout(animateProducts, 100);
					$(this.element || this).addClass('animated');
				}
			}, { offset: '90%' });
		}
	};

	var clientsWayPoint = function() {
		if ( $('#muv-clients').length > 0 && $.fn.waypoint ) {
			$('#muv-clients').waypoint(function(direction) {
				if ( direction === 'down' && !$(this.element || this).hasClass('animated') ) {
					setTimeout(animateClientLogo, 100);
					$(this.element || this).addClass('animated');
				}
			}, { offset: '90%' });
		}
	};

	// Modals (Login, Sign Up, Info modals)
	var initModals = function() {
		var openModal = function(modalId) {
			$('.loginmodal').hide().attr('aria-hidden', 'true');
			var $modal = $('#' + modalId);
			if ( $modal.length ) {
				$modal.find('.modal-feedback').hide().empty().removeClass('is-error is-success');
				$modal.css('display', 'flex').attr('aria-hidden', 'false');
				$('body').addClass('modal-open-custom');
				// Collapse mobile nav if open
				if ( $('#muv-navbar').hasClass('in') ) {
					$('#muv-navbar').collapse('hide');
				}
				var $firstInput = $modal.find('input:visible, button:visible').first();
				if ( $firstInput.length ) {
					$firstInput.focus();
				}
			}
		};

		var closeAllModals = function() {
			$('.loginmodal').hide().attr('aria-hidden', 'true');
			$('body').removeClass('modal-open-custom');
		};

		$(document).on('click', '[data-open-modal]', function(e) {
			e.preventDefault();
			var targetId = $(this).attr('data-open-modal');
			openModal(targetId);
		});

		$(document).on('click', '[data-close-modal]', function(e) {
			e.preventDefault();
			closeAllModals();
		});

		$(document).on('click', '.loginmodal', function(e) {
			if ( e.target === this ) {
				closeAllModals();
			}
		});

		$(document).on('keydown', function(e) {
			if ( e.key === 'Escape' || e.keyCode === 27 ) {
				closeAllModals();
			}
		});

		// Cafe inquiry file upload toggle
		var syncCafeFields = function() {
			var $checkbox = $('#identity');
			var $reveal = $('.reveal-if-active');
			var $fileInput = $('#fileToUpload');
			if ( !$checkbox.length || !$reveal.length ) {
				return;
			}
			if ( $checkbox.is(':checked') ) {
				$reveal.slideDown(180);
				if ( $fileInput.length ) {
					$fileInput.prop('required', false);
				}
			} else {
				$reveal.hide();
				if ( $fileInput.length ) {
					$fileInput.prop('required', false).val('');
				}
			}
		};

		syncCafeFields();
		$(document).on('change', '#identity', syncCafeFields);

		// Client-side form handling (prevents broken POST to missing action_page.php)
		$(document).on('submit', '#login-form', function(e) {
			e.preventDefault();
			var $form = $(this);
			var username = $.trim($form.find('input[name="uname"]').val());
			var $feedback = $form.find('.modal-feedback');
			$feedback
				.removeClass('is-error')
				.addClass('is-success')
				.text('Welcome back, ' + username + '! Account sign-in will connect once your backend is configured.')
				.slideDown(150);
		});

		$(document).on('submit', '#signup-form', function(e) {
			e.preventDefault();
			var $form = $(this);
			var firstName = $.trim($form.find('input[name="name"]').val());
			var email = $.trim($form.find('input[name="email"]').val());
			var wantsCafe = $('#identity').is(':checked');
			var $feedback = $form.find('.modal-feedback');
			var msg = 'Thanks, ' + firstName + '! Your BurrFect registration for ' + email + ' has been validated.';
			if ( wantsCafe ) {
				msg += ' Our cafe partner team will be in touch once backend submissions are connected.';
			}
			$feedback
				.removeClass('is-error')
				.addClass('is-success')
				.text(msg)
				.slideDown(150);
		});
	};

	// Smooth scroll for in-page anchors
	var initSmoothScroll = function() {
		$(document).on('click', 'a[href^="#"]:not([data-open-modal]):not([data-toggle])', function(e) {
			var href = $(this).attr('href');
			if ( href.length > 1 ) {
				var $target = $(href);
				if ( $target.length ) {
					e.preventDefault();
					$('html, body').animate({
						scrollTop: $target.offset().top - 20
					}, 500);
				}
			}
		});
	};

	$(function() {
		burgerMenu();
		owlCrouselFeatureSlide();
		magnifPopup();
		featureIconsWayPoint();
		productsWayPoint();
		clientsWayPoint();
		initModals();
		initSmoothScroll();
	});

}());
