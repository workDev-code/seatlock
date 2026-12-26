package com.emirkabacali.seatlock.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Forwards client-side routes to the React entry point when the UI is served by Spring Boot.
 * API routes live under {@code /api/v1} and are handled by their own controllers.
 */
@Controller
public class SpaController {

	@GetMapping({ "/", "/events", "/events/{id}", "/events/{id}/seats", "/checkout/{id}", "/bookings" })
	public String index() {
		return "forward:/index.html";
	}

}
