const { Staff } = require("../Models/staffModel");
const WeeklySchedule = require("../Models/weeklyScheduleModel");

/**
 * Resolves whether the authenticated user is a non-admin mentor and returns
 * their assigned batch IDs and branch IDs.
 * Admins / Super Admins are never restricted.
 */
const getMentorScope = async (req) => {
  if (
    req.userType === "admin" ||
    (req.userRole && /^(super\s*)?admin$/i.test(req.userRole.trim()))
  ) {
    return {
      isRestrictedMentor: false,
      mentorId: null,
      assignedBatchIds: null,
      assignedBranchIds: null,
    };
  }

  if (req.userType === "staff" && req.userId) {
    const staff = await Staff.findById(req.userId)
      .select("isMentor role branch isMultipleBranch multipleBranches")
      .populate("role", "role")
      .lean();

    const roleName = (staff?.role?.role || req.userRole || "").trim();
    if (/^(super\s*)?admin$/i.test(roleName)) {
      return {
        isRestrictedMentor: false,
        mentorId: null,
        assignedBatchIds: null,
        assignedBranchIds: null,
      };
    }
    if (staff?.isMentor || /^mentor$/i.test(roleName)) {
      const schedules = await WeeklySchedule.find({ mentor: req.userId })
        .select("schedule.sub_details.batch schedule.sub_details.branch")
        .lean();

      const batchIdSet = new Set();
      const branchIdSet = new Set();

      if (staff?.branch) {
        branchIdSet.add(staff.branch.toString());
      }
      if (staff?.isMultipleBranch && Array.isArray(staff.multipleBranches)) {
        staff.multipleBranches.forEach((br) => {
          if (br) branchIdSet.add(br.toString());
        });
      }

      schedules.forEach((doc) => {
        const sub = doc?.schedule?.sub_details;
        if (Array.isArray(sub?.batch)) {
          sub.batch.forEach((b) => {
            if (b) batchIdSet.add(b.toString());
          });
        }
        if (sub?.branch) {
          branchIdSet.add(sub.branch.toString());
        }
      });

      return {
        isRestrictedMentor: true,
        mentorId: req.userId.toString(),
        assignedBatchIds: Array.from(batchIdSet),
        assignedBranchIds: Array.from(branchIdSet),
      };
    }
  }

  return {
    isRestrictedMentor: false,
    mentorId: null,
    assignedBatchIds: null,
    assignedBranchIds: null,
  };
};

module.exports = { getMentorScope };
