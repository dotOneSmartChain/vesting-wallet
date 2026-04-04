// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

import '../config/FounderConfig.sol';

abstract contract DotOneVest is FounderConfig {
    /*==================== VARIABLES =======================*/
    uint256 public vestProportion;// 25% of each founder share will be vested in each time
    uint256 public vestCount;
    uint256 public vestDiscount;

    /*==================== ARRAYS ========================*/
    uint256[] vestTimestampsArr;

    /*==================== EVENTS =========================*/
    event VestCountUpdated(
        uint256 _vestCount,
        uint256 _vestDiscount,
        uint256 _vestProportion
        );
    event DotOneReleased(
        uint256 _founderShare, 
        uint256 _releaseAmount, 
        uint256 _sharePercent,
        uint256 _founderBalance
        );

    /*==================== ERRORS ==========================*/
    error VestDoneBefore(uint256 _vestDiscount);
    error VestTimestampNotValid(
        uint256 _sentTimetamp,
        uint256 _currentTimestamp,
        uint256 _startTimestamp
    );
    error TimestampDuplicate(
        uint256 _duplicatedTimestamp,
        uint256 _index
        );

    /*==================== MODIFIERS ========================*/
    modifier vestDisable() {
        if(vestDiscount > 0) {
            _;
        } else {
            revert VestDoneBefore(vestDiscount);
        }
    }

    /*==================== DISTRIBUTE TO FOUNDERS ========================*/

    // Update vest count
    function updateVestTimestamps(uint256[] calldata timestamps) external onlyOwner zeroValuePrevent(timestamps.length) {
        // Check if there is duplication
        _timestampDupPrevent(timestamps);

        // Check if timestamps are valid
        _timestampValidation(timestamps);

        // Update mapping
        _updateTimestampMap(timestamps);
        
        // Update counts
        _updateVestCount(timestamps);
    }

    function vestTimestamp(uint256 _vestIndex) external view returns(uint256 timestamp_) {
        timestamp_ = vestTimestampsArr[_vestIndex];
    }

    function viewTimestamps() external view returns(uint256[] memory timestamps_) {
        timestamps_ = vestTimestampsArr;
    }

    function vestToFounders() public onlyOwner vestDisable {
        // Total amount to release 
        uint256 amount = releasable();

        // Release 
        for(uint256 i = 0; i < foundersArr.length; i++) {
            uint256 founderShare = (amount * foundersArr[i].percent) / PERCENTAGE_SCALE;
            uint256 founderVestShare = (founderShare * vestProportion) / PERCENTAGE_SCALE;
            _released += founderVestShare;
            Address.sendValue(
                payable(foundersArr[i].addr),
                founderVestShare
                );
            emit DotOneReleased(
                founderVestShare,
                amount,
                foundersArr[i].percent,
                foundersArr[i].addr.balance
                ); 
        }

        // Vest discount
        if(amount != 0) {
            vestDiscount--;
        }
    }

    /*=========================== HELPERS =============================*/

    function _timestampDupPrevent(uint256[] memory _timestamps) private pure {
        for(uint256 i = 0; i < _timestamps.length; i++) {
            uint256 timestampToCheck = _timestamps[i];
            for(uint256 j = i + 1; j < _timestamps.length; j++){
                if(timestampToCheck == _timestamps[j]) {
                    revert TimestampDuplicate(_timestamps[j], j);
                }
            }
        }
    }
    function _timestampValidation(uint256[] memory _timestamps) private view {
        for(uint256 i = 0; i < _timestamps.length; i++) {
            if(_timestamps[i] <= block.timestamp || _timestamps[i] < start()) {
                revert VestTimestampNotValid(_timestamps[i], block.timestamp, start());
            }
        }
    }

    function _updateTimestampMap(uint256[] memory _timestamps) private {
        vestTimestampsArr = _timestamps;

    }

    function _updateVestCount(uint256[] memory _timestamps) private {
        uint256 newCount = _timestamps.length;
        uint256 remainingPercentage;
        if(vestCount == 0 && vestDiscount == 0) {
            remainingPercentage = PERCENTAGE_SCALE;
            vestCount = newCount;
            vestDiscount = newCount;
        } else {
            remainingPercentage = (PERCENTAGE_SCALE / vestCount) * vestDiscount;
            vestCount += newCount;
            vestDiscount += newCount;
        }
        vestProportion = remainingPercentage / vestDiscount;
        emit VestCountUpdated(vestCount, vestDiscount, vestProportion);
    }

}