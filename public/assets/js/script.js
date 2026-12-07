(function($) {
	
	"use strict";
	
	//Hide Loading Box (Preloader)
	function handlePreloader() {
		if($('.loader-wrap').length){
			$('.loader-wrap').delay(1000).fadeOut(500);
		}
	}

	if ($(".preloader-close").length) {
        $(".preloader-close").on("click", function(){
            $('.loader-wrap').delay(200).fadeOut(500);
        })
    }
	
	//Update Header Style and Scroll to Top
	function headerStyle() {
		if($('.main-header').length){
			var windowpos = $(window).scrollTop();
			var siteHeader = $('.main-header');
			var scrollLink = $('.scroll-top');
			if (windowpos >= 110) {
				siteHeader.addClass('fixed-header');
				scrollLink.addClass('open');
			} else {
				siteHeader.removeClass('fixed-header');
				scrollLink.removeClass('open');
			}
		}
	}
	
	headerStyle();


		// Desktop Megamenu & Dropdown Smooth Hover-Intent (Prevents closing on diagonal mouse movement)
	(function() {
		var closeTimer = null;
		var switchTimer = null;
		var $allDropdowns = $('.main-header .navigation > li.dropdown, .sticky-header .navigation > li.dropdown');
		var $allSubmenus = $('.main-header .navigation > li.dropdown > .megamenu, .main-header .navigation > li.dropdown > ul, .sticky-header .navigation > li.dropdown > .megamenu, .sticky-header .navigation > li.dropdown > ul');

		// 1. Mouse enters a top-level dropdown parent
		$allDropdowns.on('mouseenter', function() {
			var $this = $(this);
			clearTimeout(closeTimer);

			// Check if another dropdown is already open
			var $currentlyOpen = $allDropdowns.filter('.open-dropdown').not($this);

			if ($currentlyOpen.length > 0) {
				// Another dropdown is open! When user moves diagonally towards submenu, cursor may briefly cross adjacent li.
				// Delay switching by 250ms so diagonal traversal isn't broken.
				clearTimeout(switchTimer);
				switchTimer = setTimeout(function() {
					$currentlyOpen.removeClass('open-dropdown');
					$this.addClass('open-dropdown');
				}, 250);
			} else {
				// No dropdown currently open, open immediately
				clearTimeout(switchTimer);
				$allDropdowns.not($this).removeClass('open-dropdown');
				$this.addClass('open-dropdown');
			}
		}).on('mouseleave', function() {
			var $this = $(this);
			clearTimeout(switchTimer);
			// 350ms graceful close window to cross any whitespace or gap to submenu
			closeTimer = setTimeout(function() {
				$this.removeClass('open-dropdown');
			}, 350);
		});

		// 2. Mouse enters dropdown submenu or megamenu
		$allSubmenus.on('mouseenter', function() {
			clearTimeout(closeTimer);
			clearTimeout(switchTimer);
			var $parent = $(this).closest('li.dropdown');
			$allDropdowns.not($parent).removeClass('open-dropdown');
			$parent.addClass('open-dropdown');
		}).on('mouseleave', function() {
			var $parent = $(this).closest('li.dropdown');
			clearTimeout(closeTimer);
			closeTimer = setTimeout(function() {
				$parent.removeClass('open-dropdown');
			}, 350);
		});

		// 3. Click-to-toggle support on href="#" parent links (e.g. Services)
		$('.main-header .navigation > li.dropdown > a[href="#"], .sticky-header .navigation > li.dropdown > a[href="#"]').on('click', function(e) {
			e.preventDefault();
			var $li = $(this).closest('li.dropdown');
			if ($li.hasClass('open-dropdown')) {
				$li.removeClass('open-dropdown');
			} else {
				$allDropdowns.not($li).removeClass('open-dropdown');
				$li.addClass('open-dropdown');
			}
		});

		// 4. Click outside navigation collapses all open dropdowns
		$(document).on('click', function(e) {
			if (!$(e.target).closest('.navigation > li.dropdown, .megamenu').length) {
				$allDropdowns.removeClass('open-dropdown');
			}
		});
	})();

	//Submenu Dropdown Toggle
	if($('.main-header li.dropdown ul').length){
		$('.main-header .navigation li.dropdown').append('<div class="dropdown-btn"><span class="fas fa-angle-down"></span></div>');
		
	}

	//Mobile Nav Hide Show
	if($('.mobile-menu').length){
		
		$('.mobile-menu .menu-box').mCustomScrollbar();
		
		var mobileMenuContent = $('.main-header .menu-area .main-menu').html();
		$('.mobile-menu .menu-box .menu-outer').append(mobileMenuContent);
		$('.sticky-header .main-menu').append(mobileMenuContent);
		
		//Dropdown Button
		$('.mobile-menu li.dropdown .dropdown-btn').on('click', function() {
			$(this).toggleClass('open');
			$(this).prev('ul').slideToggle(500);
		});
		//Dropdown Button
		$('.mobile-menu li.dropdown .dropdown-btn').on('click', function() {
			$(this).prev('.megamenu').slideToggle(900);
		});
		//Menu Toggle Btn
		$('.mobile-nav-toggler').on('click', function() {
			$('body').addClass('mobile-menu-visible');
		});

		//Menu Toggle Btn
		$('.mobile-menu .menu-backdrop,.mobile-menu .close-btn').on('click', function() {
			$('body').removeClass('mobile-menu-visible');
		});
	}


	// Scroll to a Specific Div
	if($('.scroll-to-target').length){
		$(".scroll-to-target").on('click', function() {
			var target = $(this).attr('data-target');
		   // animate
		   $('html, body').animate({
			   scrollTop: $(target).offset().top
			 }, 1000);
	
		});
	}

	// Elements Animation
	if($('.wow').length){
		var wow = new WOW({
		mobile:       false
		});
		wow.init();
	}

	//Contact Form Validation
	if($('#contact-form').length){
		$('#contact-form').validate({
			rules: {
				username: {
					required: true
				},
				email: {
					required: true,
					email: true
				},
				phone: {
					required: true
				},
				subject: {
					required: true
				},
				message: {
					required: true
				}
			}
		});
	}

	//Fact Counter + Text Count
	if($('.count-box').length){
		$('.count-box').appear(function(){
	
			var $t = $(this),
				n = $t.find(".count-text").attr("data-stop"),
				r = parseInt($t.find(".count-text").attr("data-speed"), 10);
				
			if (!$t.hasClass("counted")) {
				$t.addClass("counted");
				$({
					countNum: $t.find(".count-text").text()
				}).animate({
					countNum: n
				}, {
					duration: r,
					easing: "linear",
					step: function() {
						$t.find(".count-text").text(Math.floor(this.countNum));
					},
					complete: function() {
						$t.find(".count-text").text(this.countNum);
					}
				});
			}
			
		},{accY: 0});
	}


	//LightBox / Fancybox
	if($('.lightbox-image').length) {
		$('.lightbox-image').fancybox({
			openEffect  : 'fade',
			closeEffect : 'fade',
			helpers : {
				media : {}
			}
		});
	}


	//Tabs Box
	if($('.tabs-box').length){
		$('.tabs-box .tab-buttons .tab-btn').on('click', function(e) {
			e.preventDefault();
			var target = $($(this).attr('data-tab'));
			
			if ($(target).is(':visible')){
				return false;
			}else{
				target.parents('.tabs-box').find('.tab-buttons').find('.tab-btn').removeClass('active-btn');
				$(this).addClass('active-btn');
				target.parents('.tabs-box').find('.tabs-content').find('.tab').fadeOut(0);
				target.parents('.tabs-box').find('.tabs-content').find('.tab').removeClass('active-tab');
				$(target).fadeIn(100);
				$(target).addClass('active-tab');
			}
		});
	}



	//Accordion Box
	if($('.accordion-box').length){
		$(".accordion-box").on('click', '.acc-btn', function() {
			
			var outerBox = $(this).parents('.accordion-box');
			var target = $(this).parents('.accordion');
			
			if($(this).hasClass('active')!==true){
				$(outerBox).find('.accordion .acc-btn').removeClass('active');
			}
			
			if ($(this).next('.acc-content').is(':visible')){
				return false;
			}else{
				$(this).addClass('active');
				$(outerBox).children('.accordion').removeClass('active-block');
				$(outerBox).find('.accordion').children('.acc-content').slideUp(300);
				target.addClass('active-block');
				$(this).next('.acc-content').slideDown(300);	
			}
		});	
	}


	// banner-carousel
	if ($('.banner-carousel').length) {
        $('.banner-carousel').owlCarousel({
            loop:true,
			margin:0,
			nav:true,
			animateOut: 'fadeOut',
    		animateIn: 'fadeIn',
    		active: true,
			smartSpeed: 1000,
			autoplay: 6000,
            navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
            responsive:{
                0:{
                    items:1
                },
                600:{
                    items:1
                },
                800:{
                    items:1
                },
                1024:{
                    items:1
                }
            }
        });
    }


    // single-item-carousel
	if ($('.single-item-carousel').length) {
		$('.single-item-carousel').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:1
				},
				600:{
					items:1
				},
				800:{
					items:1
				},			
				1200:{
					items:1
				}

			}
		});    		
	}


	// two-item-carousel
	if ($('.two-item-carousel').length) {
		$('.two-item-carousel').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:1
				},
				600:{
					items:1
				},
				800:{
					items:2
				},			
				1200:{
					items:2
				}

			}
		});    		
	}


    // three-item-carousel
	if ($('.three-item-carousel').length) {
		$('.three-item-carousel').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:1
				},
				600:{
					items:2
				},
				800:{
					items:2
				},			
				1200:{
					items:3
				}

			}
		});    		
	}


	// four-item-carousel
	if ($('.four-item-carousel').length) {
		$('.four-item-carousel').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:1
				},
				600:{
					items:2
				},
				800:{
					items:3
				},			
				1200:{
					items:4
				}

			}
		});    		
	}


	// five-item-carousel
	if ($('.five-item-carousel').length) {
		$('.five-item-carousel').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:2
				},
				600:{
					items:3
				},
				800:{
					items:4
				},			
				1200:{
					items:5
				}

			}
		});    		
	}


	// project-carousel
	if ($('.project-carousel').length) {
		$('.project-carousel').owlCarousel({
			loop:true,
			margin:0,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:1
				},
				600:{
					items:2
				},
				800:{
					items:3
				},			
				1200:{
					items:4
				}

			}
		});    		
	}

	// project-carousel
	if ($('.project-carousel-2').length) {
		$('.project-carousel-2').owlCarousel({
			loop:true,
			margin:30,
			nav:true,
			smartSpeed: 500,
			autoplay: 1000,
			navText: [ '<span class="fal fa-angle-left"></span>', '<span class="fal fa-angle-right"></span>' ],
			responsive:{
				0:{
					items:1
				},
				480:{
					items:2
				},
				600:{
					items:3
				},
				800:{
					items:4
				},			
				1200:{
					items:5
				}

			}
		});    		
	}



	//Add One Page nav
	if($('.scroll-nav').length) {
		$('.scroll-nav').onePageNav();
	}

	//Sortable Masonary with Filters
	function enableMasonry() {
		if($('.sortable-masonry').length){
	
			var winDow = $(window);
			// Needed variables
			var $container=$('.sortable-masonry .items-container');
			var $filter=$('.filter-btns');
	
			$container.isotope({
				filter:'*',
				 masonry: {
					columnWidth : '.masonry-item.small-column'
				 },
				animationOptions:{
					duration:500,
					easing:'linear'
				}
			});
			
	
			// Isotope Filter 
			$filter.find('li').on('click', function(){
				var selector = $(this).attr('data-filter');
	
				try {
					$container.isotope({ 
						filter	: selector,
						animationOptions: {
							duration: 500,
							easing	: 'linear',
							queue	: false
						}
					});
				} catch(err) {
	
				}
				return false;
			});
	
	
			winDow.on('resize', function(){
				var selector = $filter.find('li.active').attr('data-filter');

				$container.isotope({ 
					filter	: selector,
					animationOptions: {
						duration: 500,
						easing	: 'linear',
						queue	: false
					}
				});
			});
	
	
			var filterItemA	= $('.filter-btns li');
	
			filterItemA.on('click', function(){
				var $this = $(this);
				if ( !$this.hasClass('active')) {
					filterItemA.removeClass('active');
					$this.addClass('active');
				}
			});
		}
	}
	
	enableMasonry();


	//Price Range Slider
	if($('.price-range-slider').length){
		$( ".price-range-slider" ).slider({
			range: true,
			min: 120,
			max: 500,
			values: [ 120, 300 ],
			slide: function( event, ui ) {
			$( "input.property-amount" ).val( ui.values[ 0 ] + " - " + ui.values[ 1 ] );
			}
		});
		
		$( "input.property-amount" ).val( $( ".price-range-slider" ).slider( "values", 0 ) + " - $" + $( ".price-range-slider" ).slider( "values", 1 ) );	
	}


    // Progress Bar
	if ($('.count-bar').length) {
		$('.count-bar').appear(function(){
			var el = $(this);
			var percent = el.data('percent');
			$(el).css('width',percent).addClass('counted');
		},{accY: -50});

	}


	// page direction
	function directionswitch() {
	  	if ($('.page_direction').length) {

	    	$('.direction_switch button').on('click', function() {
			   $('body').toggleClass(function(){
			      return $(this).is('.rtl, .ltr') ? 'rtl ltr' : 'rtl';
			  })
			});
	  	};
	}


	//Search Popup
	if($('#search-popup').length){
		
		//Show Popup
		$('.search-toggler').on('click', function() {
			$('#search-popup').addClass('popup-visible');
		});
		$(document).keydown(function(e){
	        if(e.keyCode === 27) {
	            $('#search-popup').removeClass('popup-visible');
	        }
	    });
		//Hide Popup
		$('.close-search,.search-popup .overlay-layer').on('click', function() {
			$('#search-popup').removeClass('popup-visible');
		});
	}


	//nice select
	$(document).ready(function() {
      if ($.fn.niceSelect) { $('select:not(.ignore):not(.form-select)').not('.sidebar-appointment-form select').niceSelect(); }
    });

    //Jquery Spinner / Quantity Spinner
	if($('.quantity-spinner').length){
		$("input.quantity-spinner").TouchSpin({
		  verticalbuttons: true
		});
	}

	// Date picker
	function datepicker () {
	    if ($('#datepicker').length) {
	        $('#datepicker').datepicker();
	    };
	}

    

	/*	=========================================================================
	When document is Scrollig, do
	========================================================================== */

	jQuery(document).on('ready', function () {
		(function ($) {
			// add your functions
			directionswitch();
			datepicker ();
		})(jQuery);
	});



	/* ==========================================================================
   When document is Scrollig, do
   ========================================================================== */
	
	$(window).on('scroll', function() {
		headerStyle();
	});

	
	
	/* ==========================================================================
   When document is loaded, do
   ========================================================================== */
	
	$(window).on('load', function() {
		handlePreloader();
		enableMasonry();
	});

	

	// Bootstrap Accordion Toggle Support for Surgery FAQs
	$(document).on('click', '.accordion-button, .accordion-header button', function (e) {
		e.preventDefault();
		var target = $(this).attr('data-target') || $(this).attr('data-bs-target');
		if (!target) return;
		var $target = $(target);
		var parent = $(this).closest('.accordion');

		if ($target.hasClass('show')) {
			$target.slideUp(250, function() {
				$(this).removeClass('show');
			});
			$(this).addClass('collapsed').attr('aria-expanded', 'false');
		} else {
			if (parent.length) {
				parent.find('.collapse.show').slideUp(250, function() {
					$(this).removeClass('show');
				});
				parent.find('.accordion-button').addClass('collapsed').attr('aria-expanded', 'false');
			}
			$target.slideDown(250, function() {
				$(this).addClass('show');
			});
			$(this).removeClass('collapsed').attr('aria-expanded', 'true');
		}
	});

	// Mitra FAQ Accordion
	$(document).on('click', '.faq-btn', function () {
		var parent = $(this).closest('.faq-accordion-item');
		if (parent.hasClass('active')) {
			parent.removeClass('active');
			parent.find('.faq-body').slideUp(250);
		} else {
			$('.faq-accordion-item').removeClass('active');
			$('.faq-accordion-item .faq-body').slideUp(250);
			parent.addClass('active');
			parent.find('.faq-body').slideDown(250);
		}
	});

	// Sticky "Need Immediate Help?" Sidebar Widget Indicator
	function initSidebarSticky() {
		var $widget = $('.sidebar-sticky-widget');
		if (!$widget.length) return;

		$(window).on('scroll', function() {
			if ($(window).scrollTop() > 400) {
				$widget.addClass('is-stuck');
			} else {
				$widget.removeClass('is-stuck');
			}
		});
	}

	// Unified Smooth AJAX Handler for All Lead & Appointment Forms
	function initAjaxInquiryForms() {
		$(document).on('submit', 'form[action*="submit-inquiry"]', function(e) {
			e.preventDefault();
			var $form = $(this);
			var $btn = $form.find('button[type="submit"], input[type="submit"]');
			var origBtnContent = $btn.html();

			function displayAlert(msg, type) {
				var $alert = $form.find('.form-feedback-alert');
				if (!$alert.length) {
					$alert = $('<div class="form-feedback-alert mt-3 mb-2" role="alert" style="font-size: 0.92rem; border-radius: 8px; padding: 12px 16px; transition: all 0.3s ease;"></div>');
					var $submitWrapper = $btn.closest('.col-12, .form-group, div').first();
					if ($submitWrapper.length) {
						$alert.insertBefore($submitWrapper);
					} else {
						$form.prepend($alert);
					}
				}
				if (type === 'success') {
					$alert.css({
						'background-color': '#E8F8F0',
						'color': '#0E6245',
						'border': '1px solid #A3E6C5',
						'display': 'block'
					}).html('<i class="fas fa-check-circle me-2"></i> ' + msg);
				} else {
					$alert.css({
						'background-color': '#FDF2F2',
						'color': '#9B1C1C',
						'border': '1px solid #F8B4B4',
						'display': 'block'
					}).html('<i class="fas fa-exclamation-circle me-2"></i> ' + msg);
				}
			}

			// Pre-flight Client Validation: Name
			var nameVal = $.trim($form.find('input[name="name"], input[name="fullname"]').val() || '');
			if (!nameVal || nameVal.length < 2) {
				displayAlert('Please provide a valid full name.', 'danger');
				$form.find('input[name="name"], input[name="fullname"]').focus();
				return;
			}

			// Pre-flight Client Validation: Indian Mobile
			var rawPhone = $.trim($form.find('input[name="phone"], input[name="mobile"]').val() || '');
			var cleanPhone = rawPhone.replace(/\D/g, '');
			if (cleanPhone.length === 12 && cleanPhone.indexOf('91') === 0) {
				cleanPhone = cleanPhone.substring(2);
			} else if (cleanPhone.length === 11 && cleanPhone.indexOf('0') === 0) {
				cleanPhone = cleanPhone.substring(1);
			}

			if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
				displayAlert('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.', 'danger');
				$form.find('input[name="phone"], input[name="mobile"]').focus();
				return;
			}

			// Reset Cloudflare Turnstile widget helper
			function resetTurnstile() {
				var tsEl = $form.find('.cf-turnstile')[0];
				if (window.turnstile && tsEl) {
					try { window.turnstile.reset(tsEl); } catch (ex) {}
				}
			}

			// Set Loading State
			$btn.prop('disabled', true);
			if ($btn.is('button')) {
				$btn.html('<i class="fas fa-spinner fa-spin me-2"></i> Submitting...');
			}

			var formData = $form.serialize();
			if (formData.indexOf('is_ajax=') === -1) {
				formData += '&is_ajax=1';
			}

			$.ajax({
				url: $form.attr('action'),
				type: 'POST',
				data: formData,
				dataType: 'json',
				headers: { 'X-Requested-With': 'XMLHttpRequest' },
				success: function(res) {
					resetTurnstile();
					if (res && res.success) {
						displayAlert(res.message || 'Thank you! Your request has been received. Redirecting...', 'success');
						setTimeout(function() {
							window.location.href = res.redirect_url || '/thank-you/';
						}, 1000);
					} else {
						$btn.prop('disabled', false).html(origBtnContent);
						displayAlert((res && res.message) ? res.message : 'Unable to submit request. Please try again.', 'danger');
					}
				},
				error: function(xhr) {
					resetTurnstile();
					$btn.prop('disabled', false).html(origBtnContent);
					var errMsg = 'Unable to connect to server. Please call us directly or retry.';
					if (xhr.responseJSON && xhr.responseJSON.message) {
						errMsg = xhr.responseJSON.message;
					}
					displayAlert(errMsg, 'danger');
				}
			});
		});
	}

	$(document).ready(function() {
		initSidebarSticky();
		initAjaxInquiryForms();
	});

})(window.jQuery);