// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

/*====================== IMPORTS ======================*/
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {FounderConfig} from "../config/FounderConfig.sol";

abstract contract Receive is FounderConfig {
    /*====================== VARIABLES ====================*/
    address public supplier;

    /*===================== EVENTS =======================*/
    event SupplierUpdated(address _supplier);
    event WalletSupplied(
        address _supplier,
        uint256 _amount
    );
    /*===================== ERRORS =======================*/
    error ZeroAddressNotAllowed(address _passedSupplier);
    error OnlyValidSupplier(
        address _valifSupplier, 
        address _msgSender
        );

    /*===================== MODIFIERS ====================*/
    modifier onlyValidSupplier() {
        if(msg.sender == supplier) {
            _;
        } else {
            revert OnlyValidSupplier(
                supplier,
                msg.sender
            );
        }
    }

    /*===================== FUNCTIONS ======================*/

    // Set supplier
    function setSupplier(address _supplier) external onlyOwner {
        if(_supplier == address(0)) {
            revert ZeroAddressNotAllowed(_supplier);
        }
        supplier = _supplier;
        emit SupplierUpdated(supplier);
    }

}