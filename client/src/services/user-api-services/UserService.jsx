
import useAxiosPrivate from "../../hooks/UseAxiosPrivate";

const UserService = () => {
  const axiosPrivate = useAxiosPrivate();

  // ======== Intern Weekly Schedule ======== //
  const takeinternweeklyschedule = async ({
    internId,
    email,
    startDate,
  } = {}) => {
    try {
      const params = {};
      if (internId) params.internId = internId;
      if (email) params.email = email;
      if (startDate) params.startDate = startDate;

      const response = await axiosPrivate.get("/internschedule", {
        params,
      });

      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern Weekly Card ======== //
  const takeinternweeklycard = async ({ internId, email } = {}) => {
    try {
      const params = {};
      if (internId) params.internId = internId;
      if (email) params.email = email;

      const response = await axiosPrivate.get(
        "/internschedule/weeklycard",
        { params }
      );

      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Notifications ======== //
  const takeallnotification = async () => {
    try {
      const response = await axiosPrivate.get(
        "/notificationmanagement/my-notifications"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  const marknotificationread = async (notificationId) => {
    try {
      const response = await axiosPrivate.patch(
        `/notificationmanagement/my-notifications/${notificationId}/read`
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  const markallnotificationsread = async () => {
    try {
      const response = await axiosPrivate.patch(
        "/notificationmanagement/my-notifications/read-all"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern Attendance ======== //
  const getMyAttendance = async () => {
    try {
      const response = await axiosPrivate.get(
        "/attendancemanagement/my-attendance"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern Materials ======== //
  const takematerials = async () => {
    try {
      const response = await axiosPrivate.get(
        "/materialmanagement/intern"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Get Material By ID ======== //
  const takematerialbyid = async (id) => {
    try {
      const response = await axiosPrivate.get(
        `/materialmanagement/${id}`
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Apply Intern Leave ======== //
  const applyinternleave = async (leaveData) => {
    try {
      const response = await axiosPrivate.post(
        "/leaverequestmanagement/intern/apply",
        leaveData
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Get My Leave Requests ======== //
  const takeinternleaverequests = async () => {
    try {
      const response = await axiosPrivate.get(
        "/leaverequestmanagement/intern/my-requests"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern Assigned Tasks ======== //
  const takealltask = async () => {
    try {
      const response = await axiosPrivate.get(
        "/taskmanagement/my-tasks"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern My Submissions ======== //
  const takemysubmissions = async () => {
    try {
      const response = await axiosPrivate.get(
        "/taskmanagement/my-submissions"
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Create Task Submission ======== //
  const createTaskSubmission = async (formData) => {
    try {
      const response = await axiosPrivate.post(
        "/taskmanagement/submissions",
        formData
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Intern Mentor Card ======== //
  const takeMyMentorCard = async ({ internId, email } = {}) => {
    const token = localStorage.getItem("SMStoken");
    const headers = token
      ? { Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}` }
      : {};

    try {
      const params = {};
      if (internId) params.internId = internId;
      if (email) params.email = email;

      const response = await axiosPrivate.get("/mentorcard/my-card", {
        params,
        headers,
      });

      return response.data;
    } catch (error) {
      if (error?.response?.status === 404 && internId) {
        try {
          const fallbackRes = await axiosPrivate.get(
            `/mentorcard/intern/${internId}`,
            { headers }
          );
          return fallbackRes.data;
        } catch (fallbackErr) {
          throw fallbackErr.response?.data || fallbackErr;
        }
      }
      throw error.response?.data || error;
    }
  };

  // ======== Intern Monthly Card ======== //
  const takeMyMonthlyCard = async ({ internId, email } = {}) => {
    try {
      const params = {};
      if (internId) params.internId = internId;
      if (email) params.email = email;

      const response = await axiosPrivate.get(
        "/internmonthlycard",
        { params }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };

  // ======== Return All Services ======== //
  return {
    takeinternweeklyschedule,
    takeinternweeklycard,
    takeMyMentorCard,
    takeallnotification,
    marknotificationread,
    markallnotificationsread,
    getMyAttendance,
    takematerials,
    takematerialbyid,
    applyinternleave,
    takeinternleaverequests,
    takealltask,
    takemysubmissions,
    createTaskSubmission,
    takeMyMonthlyCard,
  };
};

export default UserService;
