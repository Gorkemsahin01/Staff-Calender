/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";

import type { ScheduleInstance } from "../../models/schedule";
import type { UserInstance } from "../../models/user";

import FullCalendar from "@fullcalendar/react";
import interactionPlugin from "@fullcalendar/interaction";
import dayGridPlugin from "@fullcalendar/daygrid";

import type { EventInput } from "@fullcalendar/core";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
dayjs.extend(utc);
dayjs.extend(isSameOrBefore);

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Button,
  Box,
} from "@mui/material";

import { useDispatch } from "react-redux";
import { updateAssignmentDate } from "../../store/schedule/actions";

import "../profileCalendar.scss";

type Props = {
  schedule: ScheduleInstance;
  auth: UserInstance;
};

const renkler = ["#6A5ACD", "#2E8B57", "#FF8C00", "#8B0000", "#1E90FF", "#A0522D"];

const getStaffColor = (staffId: string, schedule: ScheduleInstance) => {
  const index = schedule.staffs.findIndex((s) => s.id === staffId);
  return renkler[index % renkler.length];
};

const expandPairRanges = (pairList: any[]) => {
  const expanded: Record<string, string[]> = {};

  pairList?.forEach((pair) => {
    const { staffId, startDate, endDate } = pair;

    let current = dayjs(startDate, "DD.MM.YYYY");
    const last = dayjs(endDate, "DD.MM.YYYY");

    const days: string[] = [];
    while (current.isSameOrBefore(last)) {
      days.push(current.format("YYYY-MM-DD"));
      current = current.add(1, "day");
    }

    expanded[staffId] = days;
  });

  return expanded;
};

const renderDayCell = (
  date: Date,
  schedule: ScheduleInstance,
  selectedStaffId: string
) => {
  const staff = schedule.staffs.find((s) => s.id === selectedStaffId);
  const expanded = expandPairRanges(staff?.pairList ?? []);

  let underlineColor: string | null = null;

  Object.keys(expanded).forEach((pairStaffId) => {
    if (expanded[pairStaffId].includes(dayjs(date).format("YYYY-MM-DD"))) {
      underlineColor = getStaffColor(pairStaffId, schedule);
    }
  });

  return (
    <div
      style={{
        borderBottom: underlineColor ? `3px solid ${underlineColor}` : "none",
        paddingBottom: "3px",
        width: "100%",
        textAlign: "center",
      }}
    >
      {dayjs(date).date()}
    </div>
  );
};



const CalendarContainer = ({ schedule, auth }: Props) => {
  const dispatch: any = useDispatch();
  const calendarRef = useRef<FullCalendar>(null);

  const [events, setEvents] = useState<EventInput[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState<any>(null);


  const generateEvents = () => {
    if (!selectedStaffId) return;

    const list = schedule.assignments
      .filter((a) => a.staffId === selectedStaffId)
      .map((a) => {
        const shift = schedule.shifts.find((s) => s.id === a.shiftId);
        const staff = schedule.staffs.find((s) => s.id === a.staffId);

        return {
          id: a.id,
          title: shift?.name,
          start: a.shiftStart,
          backgroundColor: getStaffColor(a.staffId, schedule),
          borderColor: getStaffColor(a.staffId, schedule),
          textColor: "#fff",
          extendedProps: {
            staff,
            staffId: a.staffId,
            shift,
            startTime: a.shiftStart,
            endTime: a.shiftEnd,
          },
        };
      });

    setEvents(list);
  };

  useEffect(() => {
    if (!selectedStaffId && schedule?.staffs?.length > 0) {
      setSelectedStaffId(schedule.staffs[0].id);
    }
  }, [schedule, selectedStaffId]);


  useEffect(() => {
    if (selectedStaffId) generateEvents();
  }, [selectedStaffId]);


const handleEventMove = async (info: any) => {
  const newDate = dayjs(info.event.start).toISOString();

  await Promise.resolve();

  dispatch(
    updateAssignmentDate({
      assignmentId: info.event.id,
      newDate,
    })
  );


};

  if (!schedule || !schedule.staffs) {
    return <div>Takvim yükleniyor...</div>;
  }

  return (
    <div className="calendar-section">

    
      <div className="staff-list">
        {schedule.staffs.map((staff) => (
          <div
            key={staff.id}
            onClick={() => setSelectedStaffId(staff.id)}
            className={`staff ${selectedStaffId === staff.id ? "active" : ""}`}
            style={{
              borderLeft: `6px solid ${getStaffColor(staff.id, schedule)}`,
            }}
          >
            <span>{staff.name}</span>
          </div>
        ))}
      </div>

      <div className="calendar-wrapper">
        <FullCalendar
          ref={calendarRef}
          locale={auth.language}
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          events={events}
          editable={true}
          droppable={true}          
          eventAllow={() => true}    
          eventDurationEditable={false}
          eventDrop={handleEventMove}
          eventResize={handleEventMove}
          dayCellContent={({ date }) =>
            renderDayCell(date, schedule, selectedStaffId!)
          }
          eventClick={(info) => {
            setModalData(info.event.extendedProps);
            setModalOpen(true);
          }}
        />
      </div>

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)}>
        <DialogTitle>📅 Etkinlik Detayı</DialogTitle>

        <DialogContent>
          {modalData && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography><b>Personel:</b> {modalData.staff?.name}</Typography>
              <Typography><b>Vardiya:</b> {modalData.shift?.name}</Typography>
              <Typography>
                <b>Tarih:</b> {dayjs(modalData.startTime).format("DD.MM.YYYY")}
              </Typography>

              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography>
                  <b>Başlangıç:</b>{" "}
                  {dayjs(modalData.startTime).format("HH:mm")}
                </Typography>
                <Typography>
                  <b>Bitiş:</b>{" "}
                  {dayjs(modalData.endTime).format("HH:mm")}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>Kapat</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default CalendarContainer;
