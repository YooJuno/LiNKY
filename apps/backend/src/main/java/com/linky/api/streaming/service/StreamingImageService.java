package com.linky.api.streaming.service;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class StreamingImageService {

    private final SimpMessagingTemplate simpMessagingTemplate;

    public void streamingImage(int robotId, String image) {
        String destination = "/topic/streaming/" + robotId;
        simpMessagingTemplate.convertAndSend(destination, image);

    }
}
