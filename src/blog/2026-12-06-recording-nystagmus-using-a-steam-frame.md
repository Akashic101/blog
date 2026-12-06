---
layout: layouts/blog.njk
title: Recording nystagmus using a Steam Frame
author: David Moll
date: 2026-12-06
tags:
  - posts
  - science
description: Using the inner-facing cameras on my VR headset to see and record involuntary movement of my eyes
socialMediaPreviewImage: /images/154152facabeb2a69a8e82766a5e5246.png
---

[[toc]]

## What and why

Last month I finally got the email from Valve that my time on the waitlist for the Steam Frame was over, and I didn't wait long to buy the 256 GB version. For those wondering: the headset itself is amazing, but not perfect. I preferred the controllers of the Index, but being able to move around without cables is a dream. And yes, sadly a 45 W power bank is not really optional.

The Frame has an amazing feature called [foveated streaming](https://en.wikipedia.org/wiki/Foveated_rendering). In short, it uses inner-facing cameras to track the user's eyes and only streams the area they are looking at in high quality, and the rest in lower quality, to save bandwidth and energy and to improve quality and FPS. And it works incredibly well: in all my hours across multiple games I was never able to trick it into a mistake or notice the low-quality areas. The plan is to use these inner-facing cameras to look at our own eyes.

As for nystagmus: I recently saw [this post](https://www.reddit.com/r/interestingasfuck/comments/1ydk8qp/eyes_start_beating_when_head_is_spun/) on Reddit and learned that the phenomenon is called nystagmus, or in this specific case _rotational nystagmus_. The eyes slowly drift against the spin to keep looking at the same point and then rapidly snap back. It's completely involuntary and happens automatically when you spin and look straight ahead.[^nystagmus]

Now we know the how and the what, but what about the why? Because I wanted to see if it can be done and what it looks like in action. Please be aware that I am not an expert on any topics talked about in this post, if you are and notice a mistake please reach out to me so I can fix it. Also do not use this to diagnose yourself, doctors are there for this.

## The setup

First I needed to find out if Valve provides an easy and/or documented way of accessing the stream of the inner-facing cameras. Sadly there doesn't seem to be an official way of doing this, but I stumbled upon an existing repo on GitHub called [FrameEyeCameraFeed](https://github.com/Curtis-VL/FrameEyeCameraFeed), which was originally designed to enable eye movement for, for example, VRChat avatars while using the Frame. It also offers a live video feed of both cameras, which was exactly what I needed.

_Prerequisite:_ I am using SSH to connect to my Frame from my PC. For this, enable **Developer Mode** in the Settings, open the Developer section and set a password for the `steamos` user, which is required for SSH.

### About the cameras

Each inward-facing camera streams 512 × 400 pixels of 8-bit grayscale video under infrared illumination, so it can see your eyes inside the dark headset. In normal use the cameras run at 15 frames per second. A maximum of 90 fps has been reported, but I couldn't get them to run that fast. The Frame's own frame rate doesn't change it, so I suspect it depends on a mix of power saving, whether a game is running and whether that game supports foveated streaming. If you find the right combination, please let me know. All work was done on SteamOS 0.5.11 (build 20261201).

The frame rate matters for this experiment. At 15 fps the camera takes a picture roughly every 67 ms. That's plenty to follow the slow drift of nystagmus, but the fast snap back is a saccade, which lasts only about 20 to 200 ms depending on how far the eye moves.[^saccade] Short ones fall between two pictures, so in the recording they show up as a jump from one frame to the next rather than a visible movement.

### Finding the Frame's IP

There are multiple ways of getting the local IP of the Frame:

* On the headset: open **Settings**, select the connected Wi-Fi network, and read the IP from its details.
* In Desktop Mode, open Konsole and run `ip -4 addr show wlan0`.
* In your router's list of connected devices.
* Or, depending on your operating system:
  | System | Command |
  |---|---|
  | macOS | `dscacheutil -q host -a name frame.local` |
  | Linux | `getent ahostsv4 frame.local` |
  | Linux with Avahi (`avahi-utils`) | `avahi-resolve -4 -n frame.local` |
  | Linux with systemd-resolved + mDNS | `resolvectl query frame.local` |
  | Windows (PowerShell) | `Resolve-DnsName frame.local -Type A` |
  | Windows (PowerShell or Command Prompt) | `ping -4 frame.local` (the IP is in the first line, even if the pings get no reply) |

**Note:** Use the IPv4 address in all the following steps, not `frame.local`. It's tempting because it's easier, but ffmpeg runs into trouble with it ([more on that below](#why-the-ip-address-matters)).

Now connect to the Frame via SSH using the password you set earlier and run `curl -fsSL https://github.com/Curtis-VL/FrameEyeCameraFeed/releases/latest/download/install.sh | sudo bash` to install FrameEyeCameraFeed, which runs as a service on boot.

### Viewing the stream

Now that FrameEyeCameraFeed is running, we can easily access the inner-facing cameras' streams. In your browser, enter `http://<steam-frame-ip>:8090/` for a preview page, or `http://<steam-frame-ip>:8090/0` or `http://<steam-frame-ip>:8090/1` for one specific eye's camera.

## Recording using ffmpeg

We now have a live output of the cameras, but no way of recording it yet. For this we can use the best software on Earth (and Mars) for anything video-related: [ffmpeg](https://ffmpeg.org/).

On your PC, run the following command to record the output of each camera and save each one to a separate file:

```bash:bash

ffmpeg -use_wallclock_as_timestamps 1 -i http://<steam-frame-ip>:8090/1 \
       -use_wallclock_as_timestamps 1 -i http://<steam-frame-ip>:8090/0 \
       -map 0 -c copy left_eye.mkv -map 1 -c copy right_eye.mkv
```

**Note:** This assumes the left eye is streaming under `/1` and the right eye under `/0`. If they are switched around, simply swap the two numbers or file names. Also, the cameras only send a proper feed while you are wearing the headset, so make sure to put it on before starting the command.

`-use_wallclock_as_timestamps` is required because the output is an MJPEG stream, which has no timing information by default. Without this option ffmpeg assumes 25 fps, so 15 fps footage plays about 1.7× too fast and looks jumpy. The option stamps each frame with the time it arrives.[^ffmpeg]

### Why the IP address matters

My Mac asks for an IPv6 address first when using `frame.local`, gets no answer, and waits about 5 seconds (I measured 5.05 s versus 0.04 s for IPv4). ffmpeg opens its inputs one after the other; while it waits on the second lookup it doesn't read the first stream, and that stream never recovers. I assume the behaviour is the same on Windows and Linux; if not, please let me know.

### The result

Wait a few seconds, move your eyes around, wink and blink, then press either `q` or `Ctrl+C` to end the recording. In the folder where you ran the command you should now have two .mkv files, each containing the output of one camera, which looks like this:

<video controls muted loop playsinline preload="metadata" width="256" height="200">
  <source src="/videos/left_eye_web.webm" type="video/webm; codecs=av01.0.04M.08">
  <source src="/videos/left_eye_web.mp4" type="video/mp4">
</video>

If you want to merge them into a single video with the outputs next to each other, run:

```bash:bash

ffmpeg -i left_eye.mkv -i right_eye.mkv \
       -filter_complex "[0:v][1:v]hstack=inputs=2[v]" -map "[v]" \
       -c:v libx264 -crf 18 -pix_fmt yuv420p both_eyes.mp4
```

This results in the following video:

<video controls muted loop playsinline preload="metadata" width="512" height="200">
  <source src="/videos/both_eyes_web.webm" type="video/webm; codecs=av01.0.04M.08">
  <source src="/videos/both_eyes_web.mp4" type="video/mp4">
</video>

## Recording using OBS

If you don't want to use ffmpeg, or want to combine the output with other things on screen, you can also use [OBS](https://obsproject.com/). For this I would recommend a browser source:

* In Sources, click + → Browser and name it "Left eye".
* Set the URL to `http://<steam-frame-ip>:8090/1`, the width to 512 and the height to 400.
* Custom CSS: `body { margin: 0; background: transparent; }`
* Repeat for "Right eye" with `/0`.
* Place both side by side. For a canvas that exactly fits both, go to Settings → Video → Base (Canvas) Resolution and set it to 1024x400.

From here on you can click "Start Recording" and you will also get a video file on your system.

## Recording nystagmus

Now, after this lengthy setup, the final step is rather easy:

* **Safety first:** clear the space around your chair and ideally have someone nearby who can stop you. You can't see the room while spinning, and you will be dizzy afterwards.
* Put on the Frame and sit down in a swivel chair.
* Start the recording using either ffmpeg or OBS.
* Push yourself off the ground so you start spinning, and look straight ahead inside the headset.
* After you have come to a stop, keep looking straight ahead for a few more seconds, then end the recording.

In the video you can see your eyes drift slowly to one side and jump back, over and over: **rotational nystagmus**.

<!-- TODO: add the nystagmus recording here -->

## What is nystagmus?

Nystagmus is the name for rhythmic, involuntary movement of the eyes. The most common form, and the one we just recorded, has two parts: a **slow phase**, where the eyes drift in one direction, and a **fast phase**, where they snap back. It's named after the fast phase, because that's what you notice: if the eyes keep jumping to the left, it's called a _left-beating_ nystagmus.[^nystagmus]

### Why the eyes do it

The reason is a reflex that keeps your vision stable: the **vestibulo-ocular reflex** (VOR). Each inner ear has three semicircular canals, at right angles to each other and filled with a fluid called endolymph. When your head turns, the fluid lags behind and bends a small gelatinous cap called the cupula, which sits on top of sensory hair cells.[^canals] Your brain reads that signal and moves your eyes in the opposite direction at the same speed, so the image on your retina stays still. Your eyes lag behind your head by less than 10 ms, which makes the VOR one of the fastest reflexes in the human body. People whose VOR doesn't work properly struggle to read, because every tiny head movement shakes the text.[^vor]

For a small head turn, that's all that happens. When you keep spinning, though, the eyes reach the edge of what they can rotate. The brain then resets them with a quick jump in the direction of the spin, picks a new point to look at, and the slow drift starts again. Drift, jump, drift, jump: that's the nystagmus.[^nystagmus]

### Why it continues after you stop

If you spin at a constant speed, the fluid in the canals catches up with your head within about 10 seconds, the cupula straightens, and the signal stops.[^canals] When you then stop suddenly, the fluid keeps moving for a moment and bends the cupula the _other_ way. Your brain thinks you're now spinning in the opposite direction, which is why the room seems to keep turning, and why the fast phase of your nystagmus now points against the direction you were spinning. This is called **post-rotatory nystagmus**,[^nystagmus] and it's why it's worth keeping the recording running for a bit after you stop.

There is one more catch. Looking at a fixed point suppresses this kind of nystagmus. That's why doctors examine it with Frenzel goggles, whose strong magnifying lenses stop the patient from focusing on anything,[^frenzel] or with goggles that track the eyes with infrared cameras in a dark room, called videonystagmography.[^vng] Which, if you think about it, is pretty much what we just built with the Frame. The darker and emptier the scene in the headset, the more clearly you should see it.

### Other kinds of nystagmus

Rotation is only one way to trigger it. Normal, harmless forms include:

* **Optokinetic nystagmus:** when you watch something move through your whole field of view, like the landscape from the side window of a moving car, your eyes follow it and jump back, over and over. Doctors use rotating drums with stripes to test it.[^okr]
* **Caloric nystagmus:** putting warm or cold water or air into the ear canal creates a current in the fluid of the nearby semicircular canal and triggers nystagmus without any rotation. Doctors use it to check whether both inner ears work equally well.[^caloric]

Nystagmus can also be a sign that something is wrong:[^nystagmus]

* **Infantile nystagmus** is present from early childhood and can come with reduced vision.
* **Vestibular nystagmus** can come from inner ear problems like [benign paroxysmal positional vertigo](https://en.wikipedia.org/wiki/Benign_paroxysmal_positional_vertigo), Ménière's disease or an inflamed balance nerve.
* **Central nystagmus** comes from disorders of the central nervous system. In older people the most common cause is a stroke, and it's also a symptom of multiple sclerosis.[^ms]
* **Alcohol and some medications** can cause it as well. That's why police officers in some countries ask drivers to follow a pen with their eyes: the _horizontal gaze nystagmus_ test.[^sobriety]

If your eyes do this without you spinning, see a doctor. This post is a fun experiment, not a diagnosis.

## Conclusion

In the end this was a fun little experiment on my own eyes. Nystagmus is something that happens to all of us whenever we spin, but we never get to see it ourselves, because it's our own eyes doing it. Seeing it requires a second person, or equipment that usually sits in a doctor's office. It turns out a VR headset, an open-source tool from GitHub and one ffmpeg command are enough to watch it happen on your own eyes.

There is still room for improvement. At 15 fps the fast phase is often just a jump between two frames, so if anyone figures out how to get the cameras to run at their reported 90 fps, I would love to hear about it and try this again in slow motion. Until then, I'll keep spinning in my chair, now with a good excuse.

# Sources

[^nystagmus]: ["Nystagmus"](https://en.wikipedia.org/wiki/Nystagmus), Wikipedia.
[^saccade]: ["Saccade"](https://en.wikipedia.org/wiki/Saccade), Wikipedia.
[^ffmpeg]: ["Format Options: use_wallclock_as_timestamps"](https://ffmpeg.org/ffmpeg-formats.html#Format-Options), FFmpeg documentation.
[^canals]: ["Semicircular canals"](https://en.wikipedia.org/wiki/Semicircular_canals), Wikipedia.
[^vor]: ["Vestibulo-ocular reflex"](https://en.wikipedia.org/wiki/Vestibulo-ocular_reflex), Wikipedia.
[^frenzel]: ["Frenzel goggles"](https://en.wikipedia.org/wiki/Frenzel_goggles), Wikipedia.
[^vng]: ["Videonystagmography"](https://en.wikipedia.org/wiki/Videonystagmography), Wikipedia.
[^okr]: ["Optokinetic response"](https://en.wikipedia.org/wiki/Optokinetic_response), Wikipedia.
[^caloric]: ["Caloric reflex test"](https://en.wikipedia.org/wiki/Caloric_reflex_test), Wikipedia.
[^ms]: ["Signs and symptoms of multiple sclerosis"](https://en.wikipedia.org/wiki/Signs_and_symptoms_of_multiple_sclerosis), Wikipedia.
[^sobriety]: ["Field sobriety testing"](https://en.wikipedia.org/wiki/Field_sobriety_testing), Wikipedia.
