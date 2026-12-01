const ActivityLog = require('../models/ActivityLog');

let ioInstance = null;

const setSocketInstance = (io) => {
  ioInstance = io;
};

const emitAdminActivityNotification = async (activityDoc) => {
  if (!ioInstance || !activityDoc) return;
  try {
    const unreadNotifications = await ActivityLog.countDocuments({ isReadByAdmin: false });
    ioInstance.to('admins').emit('admin:new-activity', {
      activity: activityDoc,
      unreadNotifications,
    });
  } catch (err) {
    console.error('Socket notification emit failed:', err.message);
  }
};

module.exports = {
  setSocketInstance,
  emitAdminActivityNotification,
};
