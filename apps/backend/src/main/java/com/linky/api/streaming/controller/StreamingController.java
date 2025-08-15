package com.linky.api.streaming.controller;

import com.linky.api.streaming.service.StreamingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RequiredArgsConstructor
@RestController
@RequestMapping("api/v1/streaming")
public class StreamingController {

    private final StreamingService streamingService;

    @GetMapping(value="/subscribe/{robotId}", produces= MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(@PathVariable int robotId) {
        return streamingService.addRobotEmitter(robotId);
    }

//    @GetMapping(value="/location/subscribe/{robotId}", produces= MediaType.TEXT_EVENT_STREAM_VALUE)
//    public SseEmitter subscribeLocation(@PathVariable int robotId) {
//        return streamingService.addLocationEmitter(robotId);
//    }
}
