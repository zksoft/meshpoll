// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract MeshPoll {
    struct Poll { address creator; string question; string optA; string optB; uint256 votesA; uint256 votesB; uint256 endAt; }
    Poll[] public polls;
    mapping(uint256 => mapping(address => bool)) public voted;
    mapping(address => uint256[]) private myPolls;
    event PollCreated(uint256 indexed id, address indexed creator);
    event Voted(uint256 indexed id, bool choiceA);
    function createPoll(string calldata question, string calldata optA, string calldata optB, uint256 endAt) external returns (uint256 id) {
        require(endAt > block.timestamp, "Future");
        id = polls.length;
        polls.push(Poll(msg.sender, question, optA, optB, 0, 0, endAt));
        myPolls[msg.sender].push(id);
        emit PollCreated(id, msg.sender);
    }
    function vote(uint256 id, bool choiceA) external {
        Poll storage p = polls[id];
        require(block.timestamp < p.endAt && !voted[id][msg.sender], "Invalid");
        voted[id][msg.sender] = true;
        if (choiceA) p.votesA++; else p.votesB++;
        emit Voted(id, choiceA);
    }
    function getPoll(uint256 id) external view returns (address creator, string memory question, string memory optA, string memory optB, uint256 votesA, uint256 votesB, uint256 endAt) {
        Poll storage p = polls[id];
        return (p.creator, p.question, p.optA, p.optB, p.votesA, p.votesB, p.endAt);
    }
    function totalPolls() external view returns (uint256) { return polls.length; }
    function getMyPolls() external view returns (uint256[] memory) { return myPolls[msg.sender]; }
}
