import React, { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import localforage from "localforage";
import {
  Bell,
  Upload,
  Users,
  Phone,
  CheckCircle2,
  Clock3,
  Search,
} from "lucide-react";

export default function App() {

  //States
  
  const [leads, setLeads] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const isFirstSave = useRef(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("Dashboard");
    
  const [form, setForm] = useState({
    name: "",
    phone: "",
    status: "New",
    discussion: "",
    reminder: "",
    meeting: "",
    priority: "Medium",
    callTime: "Morning",
    callTimestamp: "",
    evening: false,
  });

  //Notifications Permission
  useEffect(() => {

  if ("Notification" in window) {
    Notification.requestPermission();
  }

}, []);

  //Reminder Checker
  useEffect(() => {

  const interval = setInterval(() => {

    const now = new Date();

    const currentTime =
      now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    leads.forEach((lead) => {

      if (
        lead.callTimestamp === currentTime &&
        !lead.notified
      ) {

        

     // Browser notification

        new Notification(
          `Call ${lead.name}`,
          {
            body:
              `Phone: ${lead.phone}`,
          }
        );

        // Prevent duplicate notifications
        lead.notified = true;
      }

    });

  }, 30000);

  return () => clearInterval(interval);

}, [leads]);

  
  //Load IndexedDB 
        
        useEffect(() => {
          const loadLeads = async () => {
            try {
              const savedLeads = await localforage.getItem("crm-leads");
              if (savedLeads) {
                setLeads(savedLeads);
              }
            } catch (err) {
              console.error("Error loading leads:", err);
            } finally {
              setIsLoaded(true);
            }
          };
          loadLeads();
        }, []);

        //Save IndexedDB 

        useEffect(() => {
          if (!isLoaded) return;
          if (isFirstSave.current) {
            isFirstSave.current = false;
            return;
          }
          const saveLeads = async () => {
            try {
              await localforage.setItem("crm-leads", leads);
            } catch (err) {
              console.error("Error saving leads:", err);
            }
          };
          saveLeads();
        }, [leads, isLoaded]);




  // ADD LEAD
  const updateLead = (
  id,
  field,
  value
) => {

  const updatedLeads = leads.map(
    (lead) => {

      if (lead.id === id) {

        const updatedLead = {
          ...lead,
          [field]: value,
        };

        // AUTO EVENING SHIFT
        if (
          value === "Call in Evening"
        ) {
          updatedLead.scheduledTime =
            "4:00 PM";
        }

        // ESCALATE TO SIR
        if (
          value === "Talk to Sir"
        ) {
          updatedLead.assignedTo =
            "Sir";
        }

        return updatedLead;
      }

      return lead;
    }
  );

  setLeads(updatedLeads);
};
  const deleteLead = (id) => {
  const updated = leads.filter(
    (lead) => lead.id !== id
  );

  setLeads(updated);
};
  const addLead = () => {
    if (!form.name || !form.phone) {
      alert("Enter name and phone");
      return;
    }

    const newLead = {
      notified: false,
      id: Date.now(),
      ...form,
    };

    setLeads([newLead, ...leads]);

    setForm({
      name: "",
      phone: "",
      status: "New",
      discussion: "",
      reminder: "",
      meeting: "",
      priority: "Medium",
      evening: false,
    });
  };
  // EXPORT EXCEL
  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(leads);

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Leads"
    );

    XLSX.writeFile(workbook, "crm-leads.xlsx");
  };

  const generateCallTime = (index) => {

  const morningStart = 10 * 60 + 30; // 10:30 AM
  const morningEnd = 13 * 60; // 1 PM

  const eveningStart = 16 * 60; // 4 PM
  const eveningEnd = 18 * 60; // 6 PM

  const interval = 10; // 10 mins per lead

  let totalMinutes =
    morningStart + index * interval;

  // SHIFT TO EVENING
  if (totalMinutes >= morningEnd) {

    const extra =
      totalMinutes - morningEnd;

    totalMinutes =
      eveningStart + extra;
  }

  // LIMIT EVENING
  if (totalMinutes >= eveningEnd) {
    return "Next Day";
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const formattedHours =
    hours > 12 ? hours - 12 : hours;

  const ampm = hours >= 12 ? "PM" : "AM";

  return `${formattedHours}:${minutes
    .toString()
    .padStart(2, "0")} ${ampm}`;
};
  // IMPORT EXCEL
  const importExcel = (e) => {
    const file = e.target.files[0];

    const reader = new FileReader();

    reader.onload = (evt) => {
      const data = evt.target.result;

      const workbook = XLSX.read(data, {
        type: "binary",
      });

      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      const excelData = XLSX.utils.sheet_to_json(sheet);
      console.log(excelData);

      const formatted = excelData.map(
        
  (item, index) => ({
    id: Date.now() + Math.random(),

      name:
    item.Name ||
    item.NAME ||
    item.name ||
    item.FullName ||
    item["Full Name"] ||
    "",

    phone:
    item.Phone ||
    item.PHONE ||
    item.phone ||
    item.Mobile ||
    item.mobile ||
    item.Number ||
    item.number ||
    item.Contact ||
    item.contact ||
  "",

    status: "New",

    discussion: "",

    reminder: "",

    meeting: "",

    priority: "Medium",

    callResult: "",

    assignedTo: "You",

    scheduledTime:
      generateCallTime(index),

      notified: false,
  })
);

      setLeads((prev) => [...formatted, ...prev]);
    };

    reader.readAsBinaryString(file);
  };

  const filteredLeads = leads.filter((lead) =>
    lead.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex">
      {/* SIDEBAR */}
      <aside className="w-72 bg-[#111827] border-r border-gray-800 p-6 hidden md:block">
  <h1 className="text-3xl font-bold mb-10">
    LeadCRM
  </h1>

  <nav className="space-y-4">
    <button
      onClick={() => setActiveTab("Dashboard")}
      className={`w-full text-left p-3 rounded-xl transition ${
        activeTab === "Dashboard"
          ? "bg-blue-600"
          : "hover:bg-gray-800"
      }`}
    >
      Dashboard
    </button>
<button
  onClick={() => setActiveTab("AddLead")}
  className={`w-full text-left p-3 rounded-xl transition ${
    activeTab === "AddLead"
      ? "bg-blue-600"
      : "hover:bg-gray-800"
  }`}
>
  Add Lead
</button>
    <button
      onClick={() => setActiveTab("Leads")}
      className={`w-full text-left p-3 rounded-xl transition ${
        activeTab === "Leads"
          ? "bg-blue-600"
          : "hover:bg-gray-800"
      }`}
    >
      Leads
    </button>

    <button
      onClick={() => setActiveTab("Meetings")}
      className={`w-full text-left p-3 rounded-xl transition ${
        activeTab === "Meetings"
          ? "bg-blue-600"
          : "hover:bg-gray-800"
      }`}
    >
      Meetings
    </button>

    <button
      onClick={() => setActiveTab("Analytics")}
      className={`w-full text-left p-3 rounded-xl transition ${
        activeTab === "Analytics"
          ? "bg-blue-600"
          : "hover:bg-gray-800"
      }`}
    >
      Analytics
    </button>
  </nav>
</aside>

      {/* MAIN */}
      <main className="flex-1 p-6 overflow-y-auto">
        {/* TOPBAR */}
        <div className="flex flex-col md:flex-row justify-between gap-5 mb-8">
          <div>
            <h2 className="text-4xl font-bold">
              Lead Management CRM
            </h2>

            <p className="text-gray-400 mt-1">
              Manage all your leads smartly
            </p>
          </div>

          <div className="flex gap-3 flex-wrap">
            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-gray-400"
                size={18}
              />

              <input
                type="text"
                placeholder="Search leads..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                className="bg-[#1e293b] border border-gray-700 rounded-xl pl-10 pr-4 py-3 outline-none"
              />
            </div>

            <button
              onClick={exportToExcel}
              className="bg-green-600 hover:bg-green-700 transition px-5 py-3 rounded-xl flex items-center gap-2"
              >
              Export Excel
            </button>

            <label className="bg-blue-600 hover:bg-blue-700 transition px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer">
              <Upload size={18} />

              Import Excel

              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                hidden
                onChange={importExcel}
              />
            </label>

            <button className="bg-[#1e293b] p-3 rounded-xl">
              <Bell />
            </button>
          </div>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          <StatCard
            icon={<Users />}
            title="Total Leads"
            value={leads.length}
          />

          <StatCard
            icon={<CheckCircle2 />}
            title="Converted"
            value={
              leads.filter(
                (l) => l.status === "Converted"
              ).length
            }
          />

          <StatCard
            icon={<Clock3 />}
            title="Follow Ups"
            value={
              leads.filter(
                (l) => l.status === "Follow Up"
              ).length
            }
          />

          <StatCard
            icon={<Phone />}
            title="Calls Today"
            value={leads.length}
          />
        </div>
{/* ADD LEAD PAGE */}
{activeTab === "AddLead" && (

  <div className="bg-[#111827] border border-gray-800 rounded-3xl p-6">

    <h2 className="text-3xl font-bold mb-6">
      Add New Lead
    </h2>

    <div className="grid md:grid-cols-2 gap-4">

      {/* NAME */}
      <input
        placeholder="Lead Name"
        value={form.name}
        onChange={(e) =>
          setForm({
            ...form,
            name: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      />

      {/* PHONE */}
      <input
        placeholder="Phone Number"
        value={form.phone}
        onChange={(e) =>
          setForm({
            ...form,
            phone: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      />

      {/* STATUS */}
      <select
        value={form.status}
        onChange={(e) =>
          setForm({
            ...form,
            status: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      >
        <option>New</option>
        <option>Interested</option>
        <option>Follow Up</option>
        <option>Converted</option>
      </select>

      {/* PRIORITY */}
      <select
        value={form.priority}
        onChange={(e) =>
          setForm({
            ...form,
            priority: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      >
        <option>Low</option>
        <option>Medium</option>
        <option>High</option>
      </select>

      {/* REMINDER */}
      <input
       type="time"
      value={form.callTimestamp || ""}
      onChange={(e) =>
      setForm({
          ...form,
        callTimestamp: e.target.value,
        })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      />

      {/* MEETING */}
      <input
        type="datetime-local"
        value={form.meeting}
        onChange={(e) =>
          setForm({
            ...form,
            meeting: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      />

      {/* DISCUSSION */}
      <textarea
        placeholder="Discussion Notes"
        value={form.discussion}
        onChange={(e) =>
          setForm({
            ...form,
            discussion: e.target.value,
          })
        }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none md:col-span-2"
      />
      {/*Timings*/}

      <select
        value={form.callTime}
        onChange={(e) =>
        setForm({
            ...form,
          callTime: e.target.value,
          })
      }
        className="bg-[#1e293b] border border-gray-700 rounded-xl p-4 outline-none"
      >
        <option>Morning</option>
        <option>Afternoon</option>
        <option>Evening</option>
        <option>Night</option>
        <option>Custom</option>
      </select>

      {/* EVENING */}
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={form.evening}
          onChange={(e) =>
            setForm({
              ...form,
              evening: e.target.checked,
            })
          }
        />

        Call In Evening
      </label>

    </div>

    <button
      onClick={addLead}
      className="bg-blue-600 hover:bg-blue-700 transition px-6 py-3 rounded-xl mt-6"
    >
      Add Lead
    </button>

  </div>

)}

        {/* LEADS */}
{activeTab === "Leads" && (
  <div className="space-y-4">

    {filteredLeads.length === 0 ? (
      <div className="bg-[#111827] border border-gray-800 rounded-3xl p-10 text-center">
        <h3 className="text-2xl font-semibold">
          No Leads Found
        </h3>

        <p className="text-gray-400 mt-2">
          Add a lead or import Excel file
        </p>
      </div>
    ) : (
      filteredLeads.map((lead) => (
        <div
          key={lead.id}
          className="bg-[#111827] border border-gray-800 rounded-3xl p-6 hover:border-blue-500 transition"
        >
          <div className="flex flex-col md:flex-row justify-between items-start gap-5 mb-6">

  {/* LEFT SIDE */}
  <div>

    <h2 className="text-2xl font-bold text-white">
      {lead.name || "No Name"}
    </h2>

    <p className="text-gray-400 mt-1 text-lg">
      {lead.phone || "No Number"}
    </p>

    <div className="mt-3">
      <span className="bg-yellow-500/20 text-yellow-400 px-4 py-2 rounded-full text-sm">
        {lead.scheduledTime}
      </span>
    </div>

  </div>

  {/* RIGHT SIDE */}
  <div className="flex gap-3 flex-wrap">

    <span className="bg-blue-500/20 text-blue-400 px-4 py-2 rounded-full">
      {lead.status}
    </span>

    <span className="bg-red-500/20 text-red-400 px-4 py-2 rounded-full">
      {lead.priority}
    </span>

    <button
      onClick={() => deleteLead(lead.id)}
      className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-full transition"
    >
      Delete
    </button>

  </div>

</div>  

          {/* INFO GRID */}
          <div className="bg-[#1e293b] rounded-2xl p-4">

  <p className="text-gray-400 text-sm mb-3">
    Call Result
  </p>

  <select
    value={lead.callResult || ""}
    onChange={(e) =>
      updateLead(
        lead.id,
        "callResult",
        e.target.value
      )
    }
    className="bg-[#0f172a] border border-gray-700 rounded-xl p-3 w-full outline-none"
  >

    <option value="">
      Select Result
    </option>

    <option>No Answer</option>

    <option>Call in Evening</option>

    <option>Interested</option>

    <option>Meeting Requested</option>

    <option>Talk to Sir</option>

    <option>Converted</option>

    <option>Not Interested</option>

  </select>

</div>
          <div className="grid md:grid-cols-3 gap-4 mt-5">

            <div className="bg-[#1e293b] rounded-2xl p-4">
              <p className="text-gray-400 text-sm">
                Discussion
              </p>

              <p className="mt-2">
                {lead.discussion || "No notes"}
              </p>
            </div>

            <div className="bg-[#1e293b] rounded-2xl p-4">
              <p className="text-gray-400 text-sm">
                Reminder
              </p>

              <p className="mt-2">
                {lead.reminder || "No reminder"}
              </p>
            </div>

            <div className="bg-[#1e293b] rounded-2xl p-4">
              <p className="text-gray-400 text-sm">
                Meeting
              </p>

            <div className="bg-[#1e293b] rounded-2xl p-4">

              <p className="text-gray-400 text-sm">
              Scheduled Time
              </p>

              <p className="mt-2">
              {lead.scheduledTime}
              </p>

            </div>

              <p className="mt-2">
                {lead.meeting || "No meeting"}
              </p>
            </div>

          </div>
        </div>
      ))
    )}

  </div>
)}
</main>
</div>
);
}


function StatCard({ icon, title, value }) {
  return (
    <div className="bg-[#111827] border border-gray-800 rounded-3xl p-5">
      <div className="bg-[#1e293b] p-3 rounded-xl inline-block mb-4">
        {icon}
      </div>

      <h3 className="text-gray-400">{title}</h3>

      <p className="text-3xl font-bold mt-2">
        {value}
      </p>
    </div>
  );
}

function InfoCard({ title, value }) {
  return (
    <div className="bg-[#1e293b] rounded-2xl p-4">
      <p className="text-gray-400 text-sm">
        {title}
      </p>

      <p className="mt-2">{value}</p>
    </div>
  );
}