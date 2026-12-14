/* eslint-env jest */
import { shouldBlockStatusUpdate } from './plan';
import { PLAN_STATUS } from '../../constants/variables';
import { UNAPPROVED_PLANT_COMMUNITIES } from '../../constants/strings';

// Expired plan with unapproved plant communities could not be moved to staff
// draft, which is the only status where the plant communities can be fixed.
const plantCommunityError = { error: true, message: UNAPPROVED_PLANT_COMMUNITIES, elementId: 'pastures' };

describe('shouldBlockStatusUpdate', () => {
  it('does not block moving to staff draft when plan content has errors', () => {
    expect(shouldBlockStatusUpdate(plantCommunityError, PLAN_STATUS.STAFF_DRAFT)).toBe(false);
  });

  it('blocks other status changes when plan content has errors', () => {
    expect(shouldBlockStatusUpdate(plantCommunityError, PLAN_STATUS.APPROVED)).toBe(true);
  });

  it('does not block when there are no errors', () => {
    expect(shouldBlockStatusUpdate(false, PLAN_STATUS.APPROVED)).toBe(false);
  });
});
