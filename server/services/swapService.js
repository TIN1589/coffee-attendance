const mongoose = require('mongoose');
const SwapRequest = require('../models/SwapRequest');
const Shift = require('../models/Shift');

const createSwapRequest = async (requesterId, data) => {
  const { requesterShiftId, targetEmployeeId, targetShiftId } = data;

  if (requesterId === targetEmployeeId) {
    throw new Error('Cannot swap shift with yourself');
  }

  // Validate requester shift
  const requesterShift = await Shift.findById(requesterShiftId);
  if (!requesterShift) throw new Error('Requester shift not found');
  if (requesterShift.employeeId.toString() !== requesterId) {
    throw new Error('You do not own this shift');
  }

  let targetShift = null;
  if (targetShiftId) {
    targetShift = await Shift.findById(targetShiftId);
    if (!targetShift) throw new Error('Target shift not found');
    if (targetShift.employeeId.toString() !== targetEmployeeId) {
      throw new Error('Target shift does not belong to target employee');
    }
  }

  // Check if target is already working on the requester's shift date
  const targetExistingShift = await Shift.findOne({
    employeeId: targetEmployeeId,
    date: requesterShift.date
  });

  if (targetExistingShift && (!targetShiftId || targetExistingShift._id.toString() !== targetShiftId)) {
    throw new Error('Target employee already has a shift on the requester date');
  }

  if (targetShift) {
    // Check if requester is already working on target's shift date
    const requesterExistingShift = await Shift.findOne({
      employeeId: requesterId,
      date: targetShift.date
    });
    if (requesterExistingShift && requesterExistingShift._id.toString() !== requesterShiftId) {
       throw new Error('Requester already has a shift on the target date');
    }
  }

  const swapRequest = new SwapRequest({
    requesterId,
    requesterShiftId,
    targetEmployeeId,
    targetShiftId,
    status: 'pending_target'
  });

  await swapRequest.save();
  return swapRequest;
};

const targetRespond = async (swapId, targetUserId, action) => {
  const swapRequest = await SwapRequest.findById(swapId);
  if (!swapRequest) throw new Error('Swap request not found');

  if (swapRequest.targetEmployeeId.toString() !== targetUserId) {
    throw new Error('Unauthorized to respond to this swap request');
  }

  if (swapRequest.status !== 'pending_target') {
    throw new Error('Swap request is not pending target response');
  }

  if (action === 'accept') {
    // Re-validate unique constraints to prevent race conditions
    const requesterShift = await Shift.findById(swapRequest.requesterShiftId);
    if (!requesterShift) throw new Error('Requester shift no longer exists');

    const targetExistingShift = await Shift.findOne({
      employeeId: targetUserId,
      date: requesterShift.date
    });

    if (targetExistingShift && (!swapRequest.targetShiftId || targetExistingShift._id.toString() !== swapRequest.targetShiftId.toString())) {
      throw new Error('You already have a shift on the requester date');
    }

    swapRequest.status = 'pending_approval';
  } else if (action === 'decline') {
    swapRequest.status = 'rejected';
  } else {
    throw new Error('Invalid action, must be accept or decline');
  }

  await swapRequest.save();
  return swapRequest;
};

const managerApprove = async (swapId, managerId, action) => {
  const swapRequest = await SwapRequest.findById(swapId);
  if (!swapRequest) throw new Error('Swap request not found');

  if (swapRequest.status !== 'pending_approval') {
    throw new Error('Swap request is not pending manager approval');
  }

  if (action === 'reject') {
    swapRequest.status = 'rejected';
    swapRequest.approvedBy = managerId;
    await swapRequest.save();
    return swapRequest;
  }

  if (action !== 'approve') {
    throw new Error('Invalid action, must be approve or reject');
  }

  try {
    const requesterShift = await Shift.findById(swapRequest.requesterShiftId);
    if (!requesterShift) throw new Error('Requester shift not found');

    let targetShift = null;
    if (swapRequest.targetShiftId) {
      targetShift = await Shift.findById(swapRequest.targetShiftId);
      if (!targetShift) throw new Error('Target shift not found');
      
      // To avoid duplicate key error (employeeId + date) when swapping shifts on the same day,
      // we use a temporary ObjectId for the first shift.
      const tempId = new mongoose.Types.ObjectId();
      
      requesterShift.employeeId = tempId;
      await requesterShift.save();

      targetShift.employeeId = swapRequest.requesterId;
      await targetShift.save();
      
      requesterShift.employeeId = swapRequest.targetEmployeeId;
      await requesterShift.save();
    } else {
      // Just give away shift
      requesterShift.employeeId = swapRequest.targetEmployeeId;
      await requesterShift.save();
    }

    swapRequest.status = 'approved';
    swapRequest.approvedBy = managerId;
    await swapRequest.save();

    return swapRequest;
  } catch (error) {
    throw error; // Let controller handle it
  }
};

const getMySwapRequests = async (userId) => {
  return await SwapRequest.find({
    $or: [{ requesterId: userId }, { targetEmployeeId: userId }]
  })
  .populate('requesterId targetEmployeeId approvedBy', 'name email position')
  .populate('requesterShiftId targetShiftId')
  .sort({ createdAt: -1 });
};

const getAllSwapRequests = async () => {
  return await SwapRequest.find({})
  .populate('requesterId targetEmployeeId approvedBy', 'name email position')
  .populate('requesterShiftId targetShiftId')
  .sort({ createdAt: -1 });
};

module.exports = {
  createSwapRequest,
  targetRespond,
  managerApprove,
  getMySwapRequests,
  getAllSwapRequests,
};
