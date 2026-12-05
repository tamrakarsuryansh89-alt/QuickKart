package com.quickkart.controller;

import com.quickkart.service.AnalyticsService;
import com.quickkart.service.AnalyticsService.AnalyticsSummary;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/summary")
    public ResponseEntity<AnalyticsSummary> getSummary() {
        AnalyticsSummary summary = analyticsService.getAnalyticsSummary();
        return ResponseEntity.ok(summary);
    }
}
