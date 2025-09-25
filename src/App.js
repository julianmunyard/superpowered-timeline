import React, { useRef, useState, useEffect, useCallback } from "react";
import "./styles.css";
import { Timeline, TimelineEngine } from "@xzdarcy/react-timeline-editor";
import AudioEngine from "./AudioEngine";
import { CustomRenderer } from "./custom";
import { convertSuperpoweredTimeline } from "./utils";
import initialTimelineData from "./initialTimelineData";

export default function App() {
  const timelineState = useRef();
  const audioEngine = useRef();
  const [allAssetsDownloaded, setAllAssetsDownloaded] = useState(false);
  const [playing, setPlaying] = useState(false);

  const [snapEnabled, setSnapEnabled] = useState(true);
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [bpm, setBpm] = useState(77);
  const [currentTimelineFrameCursor, setCurrentTimelineFrameCursor] =
    useState(0);

  const [timelineData, setTimelineData] = useState(
    convertSuperpoweredTimeline(initialTimelineData)
  );

  const handleUpdate = (editorData) => {
    const newEditorData = [...editorData];
    setTimelineData(newEditorData);
    audioEngine.current.sendMessageToAudioProcessor({
      type: "timelineUpdate",
      data: { timelineData: newEditorData },
    });
  };

  const handlePlay = () => {
    audioEngine.current.webaudioManager.audioContext.resume();
    audioEngine.current.sendMessageToAudioProcessor({
      type: "command",
      data: {
        command: "play",
      },
    });
    timelineState.current.play({});
    setPlaying(true);
  };

  const handlePause = () => {
    audioEngine.current.webaudioManager.audioContext.suspend();
    timelineState.current.pause();
    setPlaying(false);
  };

  const handleTimelineFrameCursorUpdate = useCallback((timelineFrameCursor) => {
    setCurrentTimelineFrameCursor(timelineFrameCursor);
  });

  const handleAllAssetsDownloaded = useCallback(() => {
    setAllAssetsDownloaded(true);
  });

  const startEngine = async () => {
    audioEngine.current = new AudioEngine();
    audioEngine.current.onTimelineFrameCursorUpdate =
      handleTimelineFrameCursorUpdate;
    audioEngine.current.onAllAssetsDownloaded = handleAllAssetsDownloaded;
    await audioEngine.current.init();
    audioEngine.current.sendMessageToAudioProcessor({
      type: "initialTimelineData",
      data: timelineData,
    });
  };

  useEffect(() => {
    if (!audioEngine.current) startEngine();
  }, []);

  useEffect(() => {
    if (allAssetsDownloaded) {
      audioEngine.current.sendMessageToAudioProcessor({
        type: "command",
        data: {
          command: "updateMetronome",
          metronomeEnabled,
          bpm,
        },
      });
    }
  }, [allAssetsDownloaded, metronomeEnabled, bpm]);

  const handleSnap = (e) => {
    setSnapEnabled(e.target.checked);
  };

  const handleMetronome = (e) => {
    setMetronomeEnabled(e.target.checked);
  };

  const handleSetBpm = (e) => {
    setBpm(Number(e.target.value));
  };

  const handleReset = async (e) => {
    setAllAssetsDownloaded(false);
    setCurrentTimelineFrameCursor(0);
    setPlaying(false);

    timelineState.current.pause();
    timelineState.current.setTime(0);
    audioEngine.current.webaudioManager.audioContext.suspend();

    await audioEngine.current.reset();

    audioEngine.current.sendMessageToAudioProcessor({
      type: "initialTimelineData",
      data: timelineData,
    });
  };

  const handleCursorMove = (e) => {
    console.log(e);
    audioEngine.current.sendMessageToAudioProcessor({
      type: "command",
      data: {
        command: "updateCursor",
        cursorSec: Number(e),
      },
    });
  };

  const handleDownloadRegionFromWASM = (regionId, row) => {
    console.log(
      `ABOUT TO REQUEST REGION DATA FOR TRACK ${row.id} and REGION ${regionId}, FOLLOW CODE FROM HERE!`
    );
    audioEngine.current.sendMessageToAudioProcessor({
      type: "command",
      data: {
        command: "requestRegionBufferData",
        regionId: regionId,
        trackId: row.id,
      },
    });
  };

  return (
    <div className="App">
      <img className="logo" src="/superpowered.svg" />
      <h3>Sample-accurate Timeline (with metronome)</h3>
      <h4>v2.7.2 custom ES6 build with GC</h4>

      <p>
        The example demonstrates how to wire up the AdvancedAudioPlayer classes
        in a way that enable sample-accurate timeline playback.
        <br />
        <br />
        For simplicity, the example does <b>not</b> implement any advanced logic
        around the timeline transport other than play and pause. Similarly,
        timeline cursor dragging has been also been disabled.
      </p>

      {allAssetsDownloaded && (
        <div>
          <button onClick={handleReset}>RESET</button>
          <div>
            <label>Timeline snap enabled?</label>
            <input
              type="checkbox"
              checked={snapEnabled}
              onChange={handleSnap}
            />
          </div>
          <div className="tempo-settings">
            <label>BPM</label>
            <input
              type="number"
              value={bpm}
              min={40}
              max={240}
              onChange={handleSetBpm}
            />
            <label>Metronome enabled?</label>
            <input
              type="checkbox"
              checked={metronomeEnabled}
              onChange={handleMetronome}
            />
          </div>
          {!playing && <button onClick={handlePlay}>Play</button>}
          {playing && <button onClick={handlePause}>Pause</button>}
          <div className="timer">
            <span>CURRENT TIME:</span>
            <code>
              <b>
                {currentTimelineFrameCursor === 0
                  ? "0.00"
                  : (currentTimelineFrameCursor / 48000).toFixed(2)}
                <span>s</span>
              </b>
            </code>
          </div>
        </div>
      )}
      {!allAssetsDownloaded && <h3>Downloading timeline assets...</h3>}
      {/* {playing && <button onClick={handleStop}>Stop</button>} */}

      <Timeline
        style={{
          width: "100%",
          height: 600,
          opacity: allAssetsDownloaded ? 1 : 0.2,
        }}
        onChange={handleUpdate}
        ref={timelineState}
        editorData={timelineData.tracks}
        gridSnap={snapEnabled}
        scale={1}
        getActionRender={(action, row) => {
          return (
            <CustomRenderer
              action={action}
              row={row}
              onDownload={handleDownloadRegionFromWASM}
            />
          );
        }}
        // Handle timeline cursor moves
        onCursorDragEnd={handleCursorMove}
        onClickTimeArea={handleCursorMove}
      />

      <h3>Timeline component data (converted!)</h3>
      <div className="timelineData">
        <pre>{JSON.stringify(timelineData.tracks, null, 4)}</pre>
      </div>
    </div>
  );
}
