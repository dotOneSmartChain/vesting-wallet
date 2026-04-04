// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

contract PercentBound {
    /*=================== VARIABLES ===================*/
    uint16 constant public PERCENTAGE_SCALE = 10000;

    /*=================== ERRORS =====================*/
    error PercentSumUnbounded(uint16 _sum, uint16 _bound);

}