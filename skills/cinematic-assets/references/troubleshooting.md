# Generation and media troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Generator suggests a preset instead of generating | It pattern-matched your prompt | Decline and resend your literal prompt |
| A logo, letters or a real brand mark appear | The model slipped them in | Hard check fails: one re-roll with the guard moved to the start of the prompt |
| A face or human figure appears | The model added people | Hard check fails: re-roll with "no people" strengthened and any human-suggesting words removed |
| Literal black panels at the sides | Negative space was described as darkness | Re-roll with edge-to-edge phrasing (prompt-laws, the negative-space trap) |
| Subject looks frozen | Over-stabilized prompt | Lock the path, free the body: ask for ambient life |
| A haze or boundary pass looks fake | Too clean | Write the lens moment in: blur beat, particles across the lens |
| The shot is strong but the ending will not rest | The model overshot the arrival | Do not re-roll first: `scrub --trim <suggestTrim>` |
| Three failed attempts on one concept | Concept problem, not prompt problem | Back to creative-direction for a new concept |
| Job flagged by the safety filter on an abstract shot | Abstract sensory language misread | Check balance (flagged jobs are usually not charged), settle `flagged`, rewrite in plain objective words |
| Chained segments glitch at a join | Parameters differed, or the motion vector broke | Re-run `scrub` from all raws in one call (single encode); if the motion jumps, the continuation prompt did not keep heading and speed |
| A visible cut at a join even though the motion continues | Texture re-imagined at the seam | `scrub --xfade 0.25`; next time land seams in motion |
| `media.mjs` says ffmpeg not found | Not installed or not on PATH | Install (Windows `winget install --id Gyan.FFmpeg -e`, Mac `brew install ffmpeg`), open a new terminal, re-run preflight |
| No AVIF files produced | The ffmpeg build lacks libaom/SVT-AV1 | Fine: WebP and JPEG still ship; the gyan.dev full build includes AVIF encoders |
| Portrait SSIM below 0.98 | Encoder quality too low, or a filter crept in | Raise quality for that format; the pipeline must stay crop and resize only |
| Scrubbing stutters even with the gated engine | Keyframe interval too long | Re-encode with the script (it always uses `-g 8`) |
| A dropped-in clip has a visible watermark or logo | The tool adds one on this plan | Reject the clip. Never crop, blur or mask it. Use another plan or tool whose output is clean, or `runstate.mjs provider procedural` |
| `scrub` refuses with "needs --confirm-clean" | The watermark check has not been confirmed | Run `inspect`, open `watermark-corners.png`, and only if every corner is clean pass `--confirm-clean` |
| `manifest --hero-mode procedural` refuses | The captured poster and ending are missing | Run the build skill's `hero-capture` step, then `hero-still --poster ... --ending ...` |
| A dropped-in clip does not start on the user's image | The tool used text-to-video or re-imagined the frame | Check the tool was in first-frame image-to-video mode; the user regenerates |
