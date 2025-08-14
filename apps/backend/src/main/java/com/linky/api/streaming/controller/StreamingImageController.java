package com.linky.api.streaming.controller;

import com.linky.api.streaming.service.StreamingImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class StreamingImageController {

    private final StreamingImageService streamingImageService;

    public void streamingImage(int robotId, String Image) {
        streamingImageService.streamingImage(robotId, Image);

    }

}
