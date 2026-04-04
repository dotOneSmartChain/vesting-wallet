// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

/*======================= IMPORTS =======================*/
import './distribution/DotOneVest.sol';
import './fallbacks/Receive.sol';
import './distribution/DistConfig.sol';

contract Cliff is DotOneVest, Receive, DistConfig {

    /*=================== EVENTS =====================*/
    event ConfiguredDeployment(
        address _deployer,
        address _benefAddress,
        uint256 _vestStart,
        uint256 _vestCliff,
        uint256 _vestDuration
    );

    /*================= ERRORS ======================*/
    error DistProportionInvalid(
        uint16 _maxProportion, 
        uint16 _sentProportion
        );

    error DistDiscountInvalid(
        uint8 _sentDiscount,
        uint16 _product // distDiscount * distProportion
    );

    /*================= MODIFIER =====================*/
    modifier distPropValidation(uint16 _distProp) {
        if(0 < _distProp && _distProp <= 10000) {
            _;
        } else {
            revert DistProportionInvalid(10000, _distProp);
        }
    }

    modifier discount(uint8 _discount, uint16 _distProp) {
        if(_discount * _distProp == 10000) {
            _;
        } else {
            revert DistDiscountInvalid(_discount, _discount * _distProp);
        }
    }

    /*================= CONSTRUCTOR ==================*/
    constructor(
        uint64 _cliffSeconds, 
        address _owner, 
        uint64 _startTimestamp, 
        uint64 _durationSeconds
        )
        VestingWalletCliff(_cliffSeconds) 
        VestingWallet(_owner, _startTimestamp, _durationSeconds)
        {
            emit ConfiguredDeployment(
                msg.sender,
                owner(),
                start(),
                cliff(),
                duration()
            );
        }

    /*==================== Receive ====================*/
    receive() external payable onlyValidSupplier {
        emit WalletSupplied(msg.sender, msg.value);
    }
}