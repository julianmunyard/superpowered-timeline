import React, { FC } from "react";
import { CustomTimelineAction, CusTomTimelineRow } from "./mock";

export const CustomRenderer: FC<{
  action: CustomTimelineAction;
  row: CusTomTimelineRow;
}> = ({ action, row, onDownload }) => {
  return (
    <>
      <div style={{ background: action.data.color }} className={"effect"}>
        <div className={`effect0-text`}>
          <button
            onClick={() => onDownload(action.id, row)}
            style={{
              position: "absolute",
              padding: 0,
              top: -23,
              left: 0,
              height: 20,
              width: 140,
            }}
          >
            Download Region
          </button>
          <span>{`${action.data.name}`}</span>
        </div>
      </div>
      <div style={{ top: 0, left: 0, height: 10, width: 50 }}></div>
    </>
  );
};
