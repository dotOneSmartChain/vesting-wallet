// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

/*=========================== IMPORTS ==========================*/
import { VestingWalletCliff } from '@openzeppelin/contracts/finance/VestingWalletCliff.sol';

abstract contract DistConfig is VestingWalletCliff {

    /*======================== EVENTS ======================*/
    event CliffDurationUpdated(uint64 _newCliff);
    event StartTimestampUpdated(uint64 _newStart);
    event DurationUpdated(uint64 _newDuration);

    /*======================== ERRORS =======================*/
    error StartTimestampPassed(
        uint64 _startTimestamp,
        uint256 _blockTimestamp
    );

    // Update cliff duration
    function updateCliff(uint64 _newCliff) external onlyOwner zeroValuePrevent(_newCliff) {
        if(block.timestamp < _start) {
            if(_newCliff <= _duration){
                _cliff = _newCliff;
                emit CliffDurationUpdated(_newCliff);
            } else {
                revert InvalidCliffDuration(_newCliff, _duration);
            }
        } else {
            revert StartTimestampPassed(_start, block.timestamp);
        }
    }

    // Update start timestamp
    function updateStart(uint64 _newStart) external onlyOwner zeroValuePrevent(_newStart) {
        if(block.timestamp < _start) {
            _start = _newStart;
            emit StartTimestampUpdated(_newStart);
        } else {
            revert StartTimestampPassed(_start, block.timestamp);
        } 
    }

    // Extend duration
    function extendDuration(uint64 _newDuration) external onlyOwner zeroValuePrevent(_newDuration) {
        _duration = _newDuration;
        emit DurationUpdated(_newDuration);
    }

}