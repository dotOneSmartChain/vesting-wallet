// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

contract ModeControl {
    /*================== VARIABLES ===================*/
    uint256 public walletMode;

    /*=================== EVENTS ====================*/
    event ModeChanged(uint256 _mode);

    /*=================== ERRORS ====================*/
    error WalletIsInUpdateMode(uint256 _mode);
    error WalletIsInActiveMode(uint256 _mode);

    /*=================== MODIFIERS ==================*/
    modifier activeMode() {
        if(walletMode == 0) {
            _;
        } else if (walletMode == 1) {
            revert WalletIsInUpdateMode(walletMode);
        }
    }

    modifier updateMode() {
        if(walletMode == 0) {
            revert WalletIsInActiveMode(walletMode);
        } else if (walletMode == 1) {
            _;
        }
    }

    /*================== FUNCTIONS ====================*/
    function viewMode() external view returns(uint256 walletMode_) {
        walletMode_ = walletMode;
    }
}