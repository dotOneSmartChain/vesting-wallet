// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

import {Context} from "@openzeppelin/contracts/utils/Context.sol";
import '@openzeppelin/contracts/finance/VestingWalletCliff.sol';
import {Address} from "@openzeppelin/contracts/utils/Address.sol";
import '../utils/PercentBound.sol';
import './ModeControl.sol';

abstract contract FounderConfig is
                        Context,
                        VestingWalletCliff,
                        PercentBound,
                        ModeControl {

    /*================= VARIABLES ================*/
    uint16 public percentSum;// Used to check if updating founder exceeds PERCENTAGE_SCALE

    /*================= ARRAYS ==================*/
    Founder[] foundersArr;

    /*================= STRUCTS ==================*/
    struct Founder {
        address addr;
        uint16 percent;
        uint256 share;
        uint256 withdrawable;
        uint256 withdrawn;
        uint256 vestCount;
    }

    struct FounderMini {
        address addr;
        uint16 percent;
    }

    /*================= MAPPINGS ==================*/
    mapping(address => bool) private mapFounderInserted;
    mapping(address => uint256) private mapFounderIndex;
    mapping(uint256 => Founder) private mapFounderValue;

    /*================= EVENTS ===================*/
    event FounderUpdated(Founder _updatedFounder);
    event NewFounderAdded(Founder _newFounders, Founder[] _updatedFounders);
    event FoundersUpdated(Founder[] _founders);
    event FounderRemoved(Founder _removedFounder, Founder[] _founders);

    /*================ ERRORS ===================*/
    error FounderInformationNotValid(Founder _invalidFounder);
    error FounderNotFound(address _passedFounder);
    error PercentSumLessThanScale(
        uint16 _percentSum,
        uint16 _scale
    );
    error InvalidMode(uint256 _passedMode);
    error FounderNotExist(address _passedFounder);
        error NewPercentSumExceedsScale(
        uint16 _percentageScale, 
        uint16 _passedPercent, 
        uint16 _newSumPercent
    );
    error FounderDuplicate(Founder _duplicatedFounder);

    /*================= CONSTRUCTOR ====================*/
    constructor() {
        walletMode = 0;
    }

    /*================= FOUNDERS CONFIG =================*/
    // Init founders
    function updateFounders(FounderMini[] memory _founderMiniArr) external activeMode onlyOwner {
        // Check if there is duplicated founders
        _dupPrevOnFounderArr(_founderMiniArr);

        // Init founders
        _updateFounders(_founderMiniArr);
    }

    // View founders
    function viewFounders() external view returns(Founder[] memory founders_) {
        founders_ = foundersArr;
    }

    // Check if founder inserted
    function founderInserted(address _founderAddr) external view returns (bool inserted_) {
        inserted_ = mapFounderInserted[_founderAddr];
    }

    // Get founder index
    function founderIndex(address _founderArr) external view returns (uint256 index_) {
        index_ = mapFounderIndex[_founderArr];
    }

    // Get founder value
    function founderValue(uint256 _index) external view returns (Founder memory founder_) {
        founder_ = mapFounderValue[_index];
    }

    // Change the mode
    function changeMode(uint256 _mode) external onlyOwner {
        _changeMode(_mode);
    }

    // Update founder
    function updateFounderPercent(address _founderAddr, uint16 _founderPercent) external onlyOwner {
        // Check if the founder added before
        _checkFounderAdded(_founderAddr);

        // Update the percent
        _updateFounderPercent(_founderAddr, _founderPercent);
    }

    // Add founder
    function addFounder(FounderMini memory _founderMini) external updateMode onlyOwner {
        // Check if there is duplication in founders
        _duplicateFounderPrevent(_founderMini.addr, 0, foundersArr.length);

        // Check percent sum bounded with new founder percent
        (bool bounded, uint16 sum) = _updatedPercentSumCheck(_founderMini.percent);

        // Update founder array and mapping
        _addFounder(_founderMini, bounded, sum);
    }

    // Remove founder
    function removeFounder(address _founderAddr) external updateMode onlyOwner {
        // Check if the founder added before
        _checkFounderAdded(_founderAddr);

        // Update percent sum
        _decreasePercentSum(_founderAddr);

        uint256 _founderIndex_ = mapFounderIndex[_founderAddr];

        // Remove founder from mapping
        _removeFounderFromMap(_founderAddr);

        // Update founder array and ampping
        _updateFounderArrAndMap(_founderIndex_);
    }

    /*======================== HELPERS ========================*/
    function _updateFounders(FounderMini[] memory _founderMiniArr) internal {
        uint16 percents;
        for(uint256 i = 0; i < _founderMiniArr.length; i++){
            percents += _founderMiniArr[i].percent;
        }
        if(percents == PERCENTAGE_SCALE) {
            _genFounderArr(_founderMiniArr);
            _updateFounderMapping(foundersArr, 0);
            percentSum = percents;
            emit FoundersUpdated(foundersArr);
        } else {
            revert PercentSumUnbounded(percents, PERCENTAGE_SCALE);
        }
    }

    function _changeMode(uint256 _mode) internal {
        if(_mode == 0 || _mode == 1) {
            if(_mode == 0) {
                // Extract percents to check the bound
                uint16 percents;
                for(uint256 i = 0; i < foundersArr.length; i++){
                    percents += foundersArr[i].percent;
                }
                if(percents != PERCENTAGE_SCALE) {
                    revert PercentSumLessThanScale(percents, PERCENTAGE_SCALE);
                }
            }
            walletMode = _mode;
            emit ModeChanged(walletMode);
        } else {
            revert InvalidMode(_mode);
        }
    }

    function _checkFounderAdded(address _founderAddr) internal view {
        if(!mapFounderInserted[_founderAddr]) {
            revert FounderNotExist(_founderAddr);
        }
    }

    function _decreasePercentSum(address _founderAddr) internal {
        uint256 index = mapFounderIndex[_founderAddr];
        Founder memory removedFounder = foundersArr[index];
        percentSum -= removedFounder.percent; 
    }

    function _removeFounderFromMap(address _founderAddr) internal {
        uint256 index = mapFounderIndex[_founderAddr];
        mapFounderInserted[_founderAddr] = false;
        mapFounderIndex[_founderAddr] = 0;
        delete mapFounderValue[index];
    }

    function _updateFounderArrAndMap(uint256 _founderIndex) internal {
        // Get the founder value to event value
        Founder memory removedFounder = foundersArr[_founderIndex];
        // Update founder array and mappings
        for(uint256 i = _founderIndex; i < foundersArr.length - 1; i++) {

            // Mapping
            mapFounderIndex[foundersArr[i + 1].addr] = i;
            mapFounderValue[i] = foundersArr[i + 1];

            // Array
            foundersArr[i] = foundersArr[i + 1];
        }

        // Pop the last element from founder mapping
        delete mapFounderValue[foundersArr.length - 1];
        foundersArr.pop();

        // Emit event
        emit FounderRemoved(removedFounder, foundersArr);
    }

    function _updateFounderPercent(address _founderAddr, uint16 _founderPercent) internal {
        // Change wallet mode to update
        walletMode = 1;
        // Check percentage
        uint256 index = mapFounderIndex[_founderAddr];
        (bool underBound, uint16 sum) = _upperBoundCheck(index, _founderPercent);
        if(underBound) {
            mapFounderValue[index].percent = _founderPercent;
            foundersArr[index].percent = _founderPercent;
            percentSum = sum;
            emit FounderUpdated(foundersArr[index]);
        } else {
            walletMode = 0;
            revert NewPercentSumExceedsScale(
                PERCENTAGE_SCALE,
                _founderPercent,
                sum
                );
        }
    }
    function _updateFounderMapping(Founder[] memory _founders, uint256 _countStart) internal {
        for(uint256 i = _countStart; i <  _founders.length; i++) {
            mapFounderInserted[_founders[i].addr] = true;
            mapFounderIndex[_founders[i].addr] = i;
            mapFounderValue[i] = _founders[i];
        }
    }

    function _genLocalFoundersArr(FounderMini memory _founderMini) internal view returns(FounderMini[] memory founderArrLocal_) {
        founderArrLocal_ = new FounderMini[](foundersArr.length + 1);
        for(uint256 i = 0; i < foundersArr.length; i++) {
            founderArrLocal_[i] = FounderMini(foundersArr[i].addr, foundersArr[i].percent);
        }
        founderArrLocal_[foundersArr.length] = _founderMini;
    }

    function _updatedPercentSumCheck(uint16 _newFounderPercent) internal view returns ( 
                                                                                        bool bounded_, 
                                                                                        uint16 sum_
                                                                                    ) {
        for(uint256 i = 0; i < foundersArr.length; i++){
            sum_ += foundersArr[i].percent;
        }
        sum_ += _newFounderPercent;

        if(sum_ == PERCENTAGE_SCALE) {
            bounded_ = true;
        } else {
            bounded_ = false;
        }
    }

    function _addFounder(FounderMini memory _founderMini, bool _bounded, uint16 _sum) internal {
        if(_bounded){
            //Update founder array
            _pushFounderMiniToArr(_founderMini);

            // Update founder mappings
            _updateFounderMapping(foundersArr, foundersArr.length - 1);

            // Update percent sum
            percentSum = _sum;

            walletMode = 0;
            emit NewFounderAdded(foundersArr[foundersArr.length - 1], foundersArr);
        }else {
            revert PercentSumUnbounded(_sum, PERCENTAGE_SCALE);
        }
    }

    function _upperBoundCheck(uint256 _index, uint16 _newPercent) internal view returns(bool underBound_, uint16 sum_) {
        sum_ = percentSum;
        sum_ -= foundersArr[_index].percent;
        sum_ += _newPercent;
        if(sum_ <= PERCENTAGE_SCALE) {
            underBound_ = true;
        } else {
            underBound_ = false;
        }
    }

    function _dupPrevOnFounderArr(FounderMini[] memory _founderMiniArr) internal view {
        for(uint256 i = 0; i < _founderMiniArr.length; i++) {
            address addrToCheck = _founderMiniArr[i].addr;
            for(uint256 j = i + 1; j < _founderMiniArr.length; j++) {
                if(_founderMiniArr[j].addr == addrToCheck) {
                    revert FounderDuplicate(foundersArr[j]);
                }
            }
        }
    }

    function _duplicateFounderPrevent(address _addrToCheck, uint256 _countFrom, uint256 _checkCount) internal view {
        for(uint256 j = _countFrom; j < _checkCount; j++) {
            if(foundersArr[j].addr == _addrToCheck) {
                revert FounderDuplicate(foundersArr[j]);
            }
        }
    }

    function _createFounderStruct(FounderMini memory _founderMini) internal pure returns (Founder memory founder_) {
        founder_ = Founder(_founderMini.addr, _founderMini.percent, 0, 0, 0, 0);
    }

    function _genFounderArr(FounderMini[] memory _founderMini) internal {
        for(uint256 i = 0; i < _founderMini.length; i++) {
            foundersArr.push(_createFounderStruct(_founderMini[i]));
        }
    }

    function _pushFounderMiniToArr(FounderMini memory _founderMini) internal {
            Founder memory founder = Founder(_founderMini.addr, _founderMini.percent, 0, 0, 0, 0);
            foundersArr.push(founder);
    }
}