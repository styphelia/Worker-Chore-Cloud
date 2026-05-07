import React, { useRef, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

function memberDots(members) {
  if (!members?.length) return null;
  return (
    <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', paddingLeft: 2 }}>
      {members.slice(0, 5).map(m => (
        <div
          key={m.id}
          title={m.name}
          style={{ width: 6, height: 6, borderRadius: '50%', background: m.color }}
        />
      ))}
    </div>
  );
}

function renderEventContent(arg) {
  const { event } = arg;
  const { members } = event.extendedProps;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1, padding: '1px 2px', overflow: 'hidden' }}>
      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {event.title}
      </span>
      {memberDots(members)}
    </div>
  );
}

export default function CalendarView({ events, onDateClick, onEventClick, onDatesSet }) {
  const calendarRef = useRef(null);

  const fcEvents = events.map(e => ({
    id: e.id,
    title: e.title,
    start: e.start,
    end: e.end,
    backgroundColor: e.members?.[0]?.color ?? '#4A90D9',
    borderColor: e.members?.[0]?.color ?? '#4A90D9',
    extendedProps: e,
  }));

  return (
    <div style={{ flex: 1, padding: '0.75rem', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        height="100%"
        events={fcEvents}
        eventContent={renderEventContent}
        dateClick={info => onDateClick(info.dateStr, info.date)}
        eventClick={info => onEventClick(info.event.extendedProps)}
        datesSet={info => onDatesSet(info.startStr, info.endStr)}
        editable={false}
        selectable={true}
        select={info => onDateClick(info.startStr, info.start, info.endStr, info.end)}
        nowIndicator={true}
        scrollTime="08:00:00"
      />
    </div>
  );
}
